import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  PACKAGE_BADGES_MAX,
  PACKAGE_DESCRIPTION_MAX,
  PACKAGE_SLUG_MAX,
  SLUG_PATTERN,
  normalizeForSearch,
  visibleTextLength,
  type SavePackageGeneralRequest,
} from '@atlas/shared';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { DuplicateEntryError } from '../../../shared/persistence/persistence-errors.js';
import {
  PLAIN_TEXT_SANITIZER,
  type PlainTextSanitizer,
} from '../../../shared/text/plain-text-sanitizer.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { CatalogLookupService } from '../../catalogs/application/catalog-lookup.service.js';
import { DestinationLookupService } from '../../destinations/application/destination-lookup.service.js';
import { checkMediaFiles } from '../../media/application/media-checks.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import {
  PACKAGE_REPOSITORY,
  type PackageGeneralData,
  type PackageRecord,
  type PackageRepository,
} from '../domain/package.js';
import { PACKAGE_GENERAL_MESSAGES as M, PACKAGE_MESSAGES } from './package-messages.js';
import { PublishedPackageRefresher } from './package-publish.use-cases.js';
import { PackageStatus } from '../domain/package-status.js';
import {
  checkDuration,
  findPackageOrFail,
  freeSlug,
  requireActivePort,
  requireActiveRegion,
  requireSelectableEvent,
  requireSelectableShip,
  type PackageLookups,
} from './package-support.js';

const orNull = (text: string | null | undefined): string | null => text?.trim() || null;

const generalSnapshot = (data: PackageGeneralData | PackageRecord) => ({
  shipId: data.shipId,
  title: data.title,
  slug: data.slug,
  summary: data.summary,
  description: data.description,
  regionId: data.regionId,
  departurePortId: data.departurePortId,
  specialEventId: data.specialEventId,
  durationDays: data.durationDays,
  durationNights: data.durationNights,
  durationIsManual: data.durationIsManual,
  coverMediaId: data.coverMediaId,
  pdfMediaId: data.pdfMediaId,
  pdfUrl: data.pdfUrl,
  badges: [...data.badges],
  metaTitle: data.metaTitle,
  metaDescription: data.metaDescription,
});

/**
 * HU-CRU-15 · criterio 3: sin duración manual y con itinerario, los días y las noches salen del
 * itinerario y no del formulario.
 */
const withItineraryDuration = (
  before: PackageRecord,
  data: PackageGeneralData,
): PackageGeneralData => {
  const days = before.itineraryDays.length;
  if (data.durationIsManual || days < 2) return data;
  return { ...data, durationDays: days, durationNights: days - 1 };
};

/**
 * HU-CRU-10 · Paso 1 del formulario. Se guarda como borrador: resumen y descripción pueden ir
 * vacíos (se exigen al publicar). Concurrencia por `updatedAt` (RNF-CRU-15).
 */
@Injectable()
export class SavePackageGeneralUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly catalogs: CatalogLookupService,
    private readonly destinations: DestinationLookupService,
    private readonly media: MediaLookupService,
    @Inject(PLAIN_TEXT_SANITIZER) private readonly sanitizer: PlainTextSanitizer,
    private readonly audit: AuditService,
    private readonly refresher: PublishedPackageRefresher,
  ) {}

  async execute(
    id: string,
    input: SavePackageGeneralRequest,
    actor: ActorContext,
  ): Promise<PackageRecord> {
    const before = await findPackageOrFail(this.packages, id);
    const expected = new Date(input.updatedAt);
    if (before.updatedAt.getTime() !== expected.getTime()) {
      throw new ConflictException(PACKAGE_MESSAGES.conflict);
    }
    const data = withItineraryDuration(before, this.normalize(input));
    await this.validate(before, data);

    try {
      // HU-CRU-25 · criterio 6: el slug anterior de un publicado redirige (301) al nuevo.
      const redirectFrom = before.status === PackageStatus.PUBLISHED ? before.slug : null;
      const saved = await this.packages.saveGeneral(
        id,
        expected,
        data,
        actor.actorId,
        redirectFrom,
      );
      if (!saved) throw new ConflictException(PACKAGE_MESSAGES.conflict);
    } catch (error) {
      if (error instanceof DuplicateEntryError) {
        throw new ConflictException(M.slugTaken(await freeSlug(this.packages, data.slug, id)));
      }
      throw error;
    }

    await this.audit.record({
      userId: actor.actorId,
      action: 'package.general.update',
      entity: 'packages',
      entityId: id,
      before: generalSnapshot(before),
      after: generalSnapshot(data),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    const after = await findPackageOrFail(this.packages, id);
    await this.refresher.afterSave(before, after);
    return after;
  }

  private normalize(input: SavePackageGeneralRequest): PackageGeneralData {
    return {
      shipId: input.shipId,
      title: input.title.trim(),
      slug: input.slug.trim(),
      summary: input.summary.trim(),
      description: this.sanitizer.sanitize(input.description),
      regionId: input.regionId,
      departurePortId: input.departurePortId,
      specialEventId: input.specialEventId || null,
      durationDays: input.durationDays,
      durationNights: input.durationNights,
      durationIsManual: input.durationIsManual,
      coverMediaId: input.coverMediaId || null,
      pdfMediaId: input.pdfMediaId || null,
      pdfUrl: orNull(input.pdfUrl),
      badges: input.badges.map((badge) => badge.trim().replace(/\s+/g, ' ')).filter(Boolean),
      metaTitle: orNull(input.metaTitle),
      metaDescription: orNull(input.metaDescription),
    };
  }

  private async validate(before: PackageRecord, data: PackageGeneralData): Promise<void> {
    const lookups: PackageLookups = { catalogs: this.catalogs, destinations: this.destinations };
    checkDuration(data.durationDays, data.durationNights);
    if (!SLUG_PATTERN.test(data.slug) || data.slug.length > PACKAGE_SLUG_MAX) {
      throw new BadRequestException(M.slugInvalid);
    }
    const length = visibleTextLength(data.description);
    if (length > PACKAGE_DESCRIPTION_MAX) {
      throw new BadRequestException(M.descriptionTooLong(PACKAGE_DESCRIPTION_MAX, length));
    }
    this.checkBadges(data.badges);
    if (data.pdfMediaId && data.pdfUrl) throw new BadRequestException(M.pdfBoth);

    if (data.shipId !== before.shipId) {
      if (before.fareCount > 0) throw new UnprocessableEntityException(M.shipChangeWithFares);
      await requireSelectableShip(lookups, data.shipId);
    }
    if (data.regionId !== before.regionId) await requireActiveRegion(lookups, data.regionId);
    if (data.departurePortId !== before.departurePortId) {
      await requireActivePort(lookups, data.departurePortId);
    }
    if (data.specialEventId && data.specialEventId !== before.specialEventId) {
      await requireSelectableEvent(lookups, data.specialEventId);
    }
    if (data.coverMediaId && data.coverMediaId !== before.coverMediaId) {
      await checkMediaFiles(this.media, [data.coverMediaId], 'photo', {
        notFound: () => M.coverNotFound,
        profile: () => M.coverProfile,
      });
    }
    if (data.pdfMediaId && data.pdfMediaId !== before.pdfMediaId) {
      await checkMediaFiles(this.media, [data.pdfMediaId], 'pdf', {
        notFound: () => M.pdfNotFound,
        profile: () => M.pdfProfile,
      });
    }
    if (data.slug !== before.slug && (await this.packages.slugTaken(data.slug, before.id))) {
      throw new ConflictException(M.slugTaken(await freeSlug(this.packages, data.slug, before.id)));
    }
  }

  private checkBadges(badges: readonly string[]): void {
    if (badges.length > PACKAGE_BADGES_MAX) {
      throw new BadRequestException(M.badgesTooMany(PACKAGE_BADGES_MAX, badges.length));
    }
    const seen = new Set<string>();
    for (const badge of badges) {
      const key = normalizeForSearch(badge);
      if (seen.has(key)) throw new BadRequestException(M.badgeDuplicated(badge));
      seen.add(key);
    }
  }
}
