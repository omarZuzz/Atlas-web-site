import { Inject, Injectable, UnprocessableEntityException } from '@nestjs/common';
import {
  CONDITIONS_BODY_MAX,
  PACKAGE_HIGHLIGHTS_MAX,
  describeTierIssue,
  validateCancellationTiers,
  visibleTextLength,
  type PackageCruiseLineDefaults,
  type SavePackageHighlightsRequest,
  type SavePackageInclusionsRequest,
  type SavePackageTermsRequest,
} from '@atlas/shared';
import type { ActorContext } from '../../../shared/http/request-context.js';
import {
  PLAIN_TEXT_SANITIZER,
  type PlainTextSanitizer,
} from '../../../shared/text/plain-text-sanitizer.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { CatalogLookupService } from '../../catalogs/application/catalog-lookup.service.js';
import { HighlightCardsService } from '../../catalogs/application/highlight-cards.service.js';
import {
  PACKAGE_REPOSITORY,
  type PackageRecord,
  type PackageRepository,
} from '../domain/package.js';
import type { PackageTermsData } from '../domain/package-content.js';
import { PACKAGE_CONTENT_MESSAGES as M } from './package-messages.js';
import { failIfNotSaved, findForSave, orNull } from './package-step-support.js';
import { PublishedPackageRefresher } from './package-publish.use-cases.js';
import { findPackageOrFail } from './package-support.js';

const fail = (message: string): never => {
  throw new UnprocessableEntityException(message);
};

/**
 * "Cargar ítems de la naviera" (HU-CRU-19 · criterio 3), "Recargar política de la naviera"
 * (HU-CRU-22 · criterio 1) y las propinas de la naviera (HU-CRU-23): lo que se puede recargar.
 */
@Injectable()
export class GetPackageCruiseLineDefaultsUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly catalogs: CatalogLookupService,
  ) {}

  async execute(id: string): Promise<PackageCruiseLineDefaults> {
    const record = await findPackageOrFail(this.packages, id);
    const ship = await this.catalogs.shipForPackage(record.shipId);
    if (!ship) {
      return {
        inclusions: [],
        cancellationTiers: null,
        tips: { prepaidPerNightUsd: null, onboardPerNightUsd: null },
      };
    }
    const [inclusions, policy] = await Promise.all([
      this.catalogs.cruiseLineInclusions(ship.cruiseLineId),
      this.catalogs.cancellationPolicyFor(ship.cruiseLineId, record.durationNights),
    ]);
    return {
      inclusions: inclusions.map((row) => ({
        itemId: row.inclusionItemId,
        label: row.label,
        kind: row.kind,
        detail: row.detail,
      })),
      cancellationTiers: policy ? policy.tiers.map((tier) => ({ ...tier })) : null,
      tips: {
        prepaidPerNightUsd: ship.tipsPrepaidPerNightUsd,
        onboardPerNightUsd: ship.tipsOnboardPerNightUsd,
      },
    };
  }
}

/**
 * HU-CRU-19 · Paso 5. Todo se marca a mano (D-58): sin mínimo ni máximo de ítems (D-60). Un
 * ítem va en una sola columna; uno desactivado solo puede quedarse si el paquete ya lo tenía.
 */
@Injectable()
export class SavePackageInclusionsUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly catalogs: CatalogLookupService,
    private readonly audit: AuditService,
    private readonly refresher: PublishedPackageRefresher,
  ) {}

  async execute(
    id: string,
    input: SavePackageInclusionsRequest,
    actor: ActorContext,
  ): Promise<PackageRecord> {
    const { before, expected } = await findForSave(this.packages, id, input.updatedAt);
    const items = input.items.map((row) => ({
      inclusionItemId: row.inclusionItemId,
      kind: row.kind,
      detail: orNull(row.detail),
    }));
    const states = await this.catalogs.inclusionItemStates(items.map((row) => row.inclusionItemId));
    const had = new Set(before.inclusions.map((row) => row.inclusionItemId));
    const seen = new Set<string>();
    for (const row of items) {
      const state = states.get(row.inclusionItemId);
      if (!state) fail(M.inclusionNotFound);
      const label = state?.label ?? '';
      if (seen.has(row.inclusionItemId)) fail(M.inclusionRepeated(label));
      seen.add(row.inclusionItemId);
      if (!state?.isActive && !had.has(row.inclusionItemId)) fail(M.inclusionInactive(label));
    }
    // Primero Incluye y luego No incluye, cada columna en el orden recibido.
    const ordered = [
      ...items.filter((row) => row.kind === 'INCLUDED'),
      ...items.filter((row) => row.kind === 'EXCLUDED'),
    ];

    failIfNotSaved(
      await this.packages.saveInclusions(id, expected, { items: ordered }, actor.actorId),
    );
    await this.audit.record({
      userId: actor.actorId,
      action: 'package.inclusions.update',
      entity: 'packages',
      entityId: id,
      before: { inclusions: before.inclusions.map((row) => ({ ...row })) },
      after: { inclusions: ordered.map((row) => ({ ...row })) },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    const after = await findPackageOrFail(this.packages, id);
    await this.refresher.afterSave(before, after);
    return after;
  }
}

/**
 * HU-CRU-20 · Paso 6. Hasta 10 tarjetas (con menos de 3 la ficha no muestra el carrusel, lo
 * avisa el panel). Las tarjetas que no son de la biblioteca y quedan sin uso se borran.
 */
@Injectable()
export class SavePackageHighlightsUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly cards: HighlightCardsService,
    private readonly audit: AuditService,
    private readonly refresher: PublishedPackageRefresher,
  ) {}

  async execute(
    id: string,
    input: SavePackageHighlightsRequest,
    actor: ActorContext,
  ): Promise<PackageRecord> {
    const { before, expected } = await findForSave(this.packages, id, input.updatedAt);
    const cardIds = [...input.cardIds];
    if (cardIds.length > PACKAGE_HIGHLIGHTS_MAX) {
      fail(M.highlightsTooMany(PACKAGE_HIGHLIGHTS_MAX, cardIds.length));
    }
    if (new Set(cardIds).size !== cardIds.length) fail(M.highlightRepeated);
    const found = await this.cards.findManyByIds(cardIds);
    if (found.length !== cardIds.length) fail(M.highlightNotFound);

    failIfNotSaved(await this.packages.saveHighlights(id, expected, { cardIds }, actor.actorId));
    await this.audit.record({
      userId: actor.actorId,
      action: 'package.highlights.update',
      entity: 'packages',
      entityId: id,
      before: { cardIds: [...before.highlightCardIds] },
      after: { cardIds },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    const removed = before.highlightCardIds.filter((cardId) => !cardIds.includes(cardId));
    await this.cards.deleteUnused(removed);
    const after = await findPackageOrFail(this.packages, id);
    await this.refresher.afterSave(before, after);
    return after;
  }
}

const termsSnapshot = (data: PackageTermsData | PackageRecord) => ({
  conditionsBody: data.conditionsBody,
  cancellationTiers: data.cancellationTiers.map((tier) => ({ ...tier })),
  tipsIncluded: data.tipsIncluded,
  tipsPrepaidPerNightUsd: data.tipsPrepaidPerNightUsd,
  tipsOnboardPerNightUsd: data.tipsOnboardPerNightUsd,
  extras: data.extras.map((extra) => ({ ...extra })),
});

/**
 * HU-CRU-21 a HU-CRU-23 · Paso 7: condiciones (texto plano saneado, D-44), tramos de
 * cancelación (D-34), propinas y adicionales, en una sola transacción.
 */
@Injectable()
export class SavePackageTermsUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    @Inject(PLAIN_TEXT_SANITIZER) private readonly sanitizer: PlainTextSanitizer,
    private readonly audit: AuditService,
    private readonly refresher: PublishedPackageRefresher,
  ) {}

  async execute(
    id: string,
    input: SavePackageTermsRequest,
    actor: ActorContext,
  ): Promise<PackageRecord> {
    const { before, expected } = await findForSave(this.packages, id, input.updatedAt);
    const body = input.conditionsBody ? this.sanitizer.sanitize(input.conditionsBody) : '';
    const length = visibleTextLength(body);
    if (length > CONDITIONS_BODY_MAX) fail(M.conditionsTooLong(CONDITIONS_BODY_MAX, length));
    const tiers = input.cancellationTiers.map((tier) => ({ ...tier }));
    // Sin tramos se permite en borrador (se exigirá al publicar, módulo 07).
    const issues = tiers.length > 0 ? validateCancellationTiers(tiers) : [];
    if (issues.length > 0) fail(M.tiers(issues.map(describeTierIssue).join(' ')));
    const variants = new Set(before.fareVariants.map((variant) => variant.id));
    const data: PackageTermsData = {
      conditionsBody: body.trim() ? body : null,
      cancellationTiers: tiers,
      tipsIncluded: input.tipsIncluded,
      tipsPrepaidPerNightUsd: orNull(input.tipsPrepaidPerNightUsd),
      tipsOnboardPerNightUsd: orNull(input.tipsOnboardPerNightUsd),
      extras: input.extras.map((extra, index) => {
        if (extra.variantId && !variants.has(extra.variantId)) fail(M.extraVariant(index + 1));
        return {
          name: extra.name.trim(),
          description: orNull(extra.description),
          priceUsd: orNull(extra.priceUsd),
          variantId: extra.variantId || null,
        };
      }),
    };

    failIfNotSaved(await this.packages.saveTerms(id, expected, data, actor.actorId));
    await this.audit.record({
      userId: actor.actorId,
      action: 'package.terms.update',
      entity: 'packages',
      entityId: id,
      before: termsSnapshot(before),
      after: termsSnapshot(data),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    const after = await findPackageOrFail(this.packages, id);
    await this.refresher.afterSave(before, after);
    return after;
  }
}
