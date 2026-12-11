import { Inject, Injectable } from '@nestjs/common';
import type { MediaFile, PackageDetail } from '@atlas/shared';
import { CatalogLookupService } from '../../catalogs/application/catalog-lookup.service.js';
import { ConditionTemplatesService } from '../../catalogs/application/condition-templates.service.js';
import { HighlightCardsService } from '../../catalogs/application/highlight-cards.service.js';
import { DestinationLookupService } from '../../destinations/application/destination-lookup.service.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import {
  PACKAGE_REPOSITORY,
  type PackageRecord,
  type PackageRepository,
} from '../domain/package.js';
import { toVisibleStatus } from '../domain/package-status.js';
import { addUsd, timesUsd } from '../domain/package-pricing.js';
import { findPackageOrFail } from './package-support.js';

/** Lo que el formulario necesita del paquete, con los nombres de los catálogos que usa. */
@Injectable()
export class GetPackageUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly catalogs: CatalogLookupService,
    private readonly destinations: DestinationLookupService,
    private readonly media: MediaLookupService,
    private readonly highlightCards: HighlightCardsService,
    private readonly conditions: ConditionTemplatesService,
  ) {}

  async execute(id: string): Promise<PackageDetail> {
    return this.view(await findPackageOrFail(this.packages, id));
  }

  async view(record: PackageRecord): Promise<PackageDetail> {
    const [ship, region, port, event, files, labels, cabins, highlights, template] =
      await Promise.all([
        this.catalogs.shipPreview(record.shipId),
        this.destinations.region(record.regionId),
        this.catalogs.port(record.departurePortId),
        record.specialEventId ? this.destinations.specialEvent(record.specialEventId) : null,
        this.media.findViews(
          [
            record.coverMediaId,
            record.pdfMediaId,
            record.routeMapMediaId,
            record.routeMapMobileMediaId,
            ...record.itineraryDays.map((day) => day.imageMediaId),
          ].filter((value): value is string => !!value),
        ),
        this.catalogs.inclusionLabels(record.inclusions.map((row) => row.inclusionItemId)),
        this.catalogs.cabinCategories(record.shipId),
        this.highlightCards.views(record.highlightCardIds),
        this.conditions.general(),
      ]);
    const file = (fileId: string | null): MediaFile | null =>
      fileId ? (files.get(fileId) ?? null) : null;
    const portIds = [
      ...new Set(record.itineraryDays.flatMap((day) => (day.portId ? [day.portId] : []))),
    ];
    const ports = new Map(
      (await Promise.all(portIds.map((portId) => this.catalogs.port(portId)))).flatMap((row) =>
        row ? [[row.id, row] as const] : [],
      ),
    );
    if (!ship) throw new Error(`El barco ${record.shipId} del paquete ${record.id} no existe`);

    return {
      id: record.id,
      status: toVisibleStatus(record.status),
      expiredReason: record.expiredReason,
      updatedAt: record.updatedAt.toISOString(),
      createdAt: record.createdAt.toISOString(),
      saleDeadlineAt: record.saleDeadlineAt?.toISOString() ?? null,
      publishFrom: record.publishFrom?.toISOString() ?? null,
      ship,
      title: record.title,
      slug: record.slug,
      summary: record.summary,
      description: record.description,
      region: { id: record.regionId, name: region?.name ?? '' },
      departurePort: {
        id: record.departurePortId,
        name: port?.name ?? '',
        countryCode: port?.countryCode ?? '',
      },
      specialEvent: event ? { id: event.id, name: event.name } : null,
      durationDays: record.durationDays,
      durationNights: record.durationNights,
      cover: file(record.coverMediaId),
      pdf: file(record.pdfMediaId),
      pdfUrl: record.pdfUrl,
      badges: [...record.badges],
      metaTitle: record.metaTitle,
      metaDescription: record.metaDescription,
      tips: {
        included: record.tipsIncluded,
        prepaidPerNightUsd: record.tipsPrepaidPerNightUsd,
        onboardPerNightUsd: record.tipsOnboardPerNightUsd,
      },
      conditionsBody: record.conditionsBody,
      cancellationTiers: record.cancellationTiers.map((tier) => ({ ...tier })),
      inclusions: record.inclusions.map((row) => ({
        itemId: row.inclusionItemId,
        label: labels.get(row.inclusionItemId) ?? '',
        kind: row.kind,
        detail: row.detail,
      })),
      dateMode: record.dateMode,
      faresByDeparture: record.faresByDeparture,
      minPriceUsd: record.minPriceUsd,
      nextDepartureDate: record.nextDepartureDate,
      departures: record.departures.map((departure) => ({
        ...departure,
        saleClosesAt: departure.saleClosesAt?.toISOString() ?? null,
        hasFares: record.fares.some(
          (fare) => fare.departureId === null || fare.departureId === departure.id,
        ),
      })),
      fareVariants: record.fareVariants.map((variant) => ({ ...variant })),
      // Los totales los calcula MySQL; si la fila aún no se releyó, se suman aquí igual.
      fares: record.fares.map((fare) => ({
        ...fare,
        totalPerPersonUsd: fare.totalPerPersonUsd ?? addUsd(fare.programPriceUsd, fare.taxesUsd),
        totalCabinUsd:
          fare.totalCabinUsd ??
          timesUsd(addUsd(fare.programPriceUsd, fare.taxesUsd), fare.occupancy),
      })),
      cabinCategories: cabins,
      durationIsManual: record.durationIsManual,
      itineraryDays: record.itineraryDays.map((day) => {
        const dayPort = day.portId ? ports.get(day.portId) : undefined;
        return {
          dayType: day.dayType,
          port: dayPort
            ? { id: dayPort.id, name: dayPort.name, countryCode: dayPort.countryCode }
            : null,
          arrivalTime: day.arrivalTime,
          departureTime: day.departureTime,
          note: day.note,
          image: file(day.imageMediaId),
          descriptionOverride: day.descriptionOverride,
        };
      }),
      includesFlights: record.includesFlights,
      flights: record.flights.map((segment) => ({ ...segment })),
      hotelStays: record.hotelStays.map((stay) => ({ ...stay })),
      transfers: [...record.transfers],
      routeMap: file(record.routeMapMediaId),
      routeMapMobile: file(record.routeMapMobileMediaId),
      highlights: highlights.map((card) => ({
        id: card.id,
        title: card.title,
        description: card.description,
        isLibrary: card.isLibrary,
        image: card.image,
        usageCount: card.usageCount,
      })),
      extras: record.extras.map((extra) => ({ ...extra })),
      conditionTemplateBody: template?.body ?? null,
    };
  }
}
