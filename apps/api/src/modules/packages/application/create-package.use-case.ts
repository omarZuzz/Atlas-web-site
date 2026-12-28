import { Inject, Injectable } from '@nestjs/common';
import { defaultDurationDays, packageSlug, type CreatePackageRequest } from '@atlas/shared';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { CatalogLookupService } from '../../catalogs/application/catalog-lookup.service.js';
import { ConditionTemplatesService } from '../../catalogs/application/condition-templates.service.js';
import { DestinationLookupService } from '../../destinations/application/destination-lookup.service.js';
import { PACKAGE_REPOSITORY, type PackageRepository } from '../domain/package.js';
import {
  checkDuration,
  freeSlug,
  requireActivePort,
  requireActiveRegion,
  requireSelectableShip,
  type PackageLookups,
} from './package-support.js';

/** Slug de respaldo si el título no deja letras ni números (por ejemplo, solo símbolos). */
const FALLBACK_SLUG = 'paquete';

/**
 * HU-CRU-10 · criterios 1 y 3: crea el borrador (Inactivo) con barco, título, región, puerto y
 * noches (D-47), y copia de los catálogos las propinas, la plantilla general de condiciones
 * (D-44), los tramos de la política que corresponde a las noches y los ítems habituales (D-35).
 */
@Injectable()
export class CreatePackageUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly catalogs: CatalogLookupService,
    private readonly destinations: DestinationLookupService,
    private readonly conditions: ConditionTemplatesService,
    private readonly audit: AuditService,
  ) {}

  async execute(input: CreatePackageRequest, actor: ActorContext): Promise<{ id: string }> {
    const lookups: PackageLookups = { catalogs: this.catalogs, destinations: this.destinations };
    const durationDays = defaultDurationDays(input.durationNights);
    checkDuration(durationDays, input.durationNights);
    const ship = await requireSelectableShip(lookups, input.shipId);
    await requireActiveRegion(lookups, input.regionId);
    await requireActivePort(lookups, input.departurePortId);

    const [template, policy, inclusions] = await Promise.all([
      this.conditions.general(),
      this.catalogs.cancellationPolicyFor(ship.cruiseLineId, input.durationNights),
      this.catalogs.cruiseLineInclusions(ship.cruiseLineId),
    ]);
    const title = input.title.trim();
    const slug = await freeSlug(this.packages, packageSlug(title) || FALLBACK_SLUG);
    const created = await this.packages.create({
      shipId: ship.id,
      regionId: input.regionId,
      departurePortId: input.departurePortId,
      title,
      slug,
      durationDays,
      durationNights: input.durationNights,
      tipsPrepaidPerNightUsd: ship.tipsPrepaidPerNightUsd,
      tipsOnboardPerNightUsd: ship.tipsOnboardPerNightUsd,
      conditionTemplateId: template?.id ?? null,
      conditionsBody: template?.body ?? null,
      cancellationPolicyId: policy?.policyId ?? null,
      cancellationTiers: policy?.tiers ?? [],
      inclusions: inclusions.map(({ inclusionItemId, kind, detail }) => ({
        inclusionItemId,
        kind,
        detail,
      })),
      createdById: actor.actorId,
    });

    await this.audit.record({
      userId: actor.actorId,
      action: 'package.create',
      entity: 'packages',
      entityId: created.id,
      before: null,
      after: {
        title,
        slug,
        shipId: ship.id,
        regionId: input.regionId,
        departurePortId: input.departurePortId,
        durationDays,
        durationNights: input.durationNights,
        conditionTemplateId: template?.id ?? null,
        cancellationPolicyId: policy?.policyId ?? null,
        inclusionCount: inclusions.length,
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return created;
  }
}
