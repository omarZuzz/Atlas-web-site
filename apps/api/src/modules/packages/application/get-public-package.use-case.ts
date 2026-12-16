import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  isDepartureOnSale,
  isPubliclyVisible,
  type PublicPackageDetail,
  type PublicPackageResponse,
} from '@atlas/shared';
import { CatalogLookupService } from '../../catalogs/application/catalog-lookup.service.js';
import { DestinationLookupService } from '../../destinations/application/destination-lookup.service.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import {
  PACKAGE_REPOSITORY,
  type PackageRecord,
  type PackageRepository,
} from '../domain/package.js';
import {
  PUBLIC_PACKAGE_REPOSITORY,
  type PublicPackageRepository,
} from '../domain/public-package.js';
import { GetPackageUseCase } from './get-package.use-case.js';
import { PACKAGE_MESSAGES } from './package-messages.js';
import { toPublicImage } from './public-package-views.js';

/**
 * Sitio público (D-77): la ficha de un paquete que se ve en el sitio, con solo sus salidas a la
 * venta. Si el slug cambió, devuelve el actual para la redirección 301 (HU-CRU-25 · criterio 6).
 * Un paquete Inactivo, vencido o en la papelera responde 404 (D-75: el 410 queda pendiente).
 */
@Injectable()
export class GetPublicPackageUseCase {
  constructor(
    @Inject(PUBLIC_PACKAGE_REPOSITORY) private readonly publicPackages: PublicPackageRepository,
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly detail: GetPackageUseCase,
    private readonly catalogs: CatalogLookupService,
    private readonly destinations: DestinationLookupService,
    private readonly media: MediaLookupService,
  ) {}

  async execute(slug: string, now: Date = new Date()): Promise<PublicPackageResponse> {
    const id = await this.publicPackages.findIdBySlug(slug);
    if (!id) {
      const current = await this.publicPackages.findCurrentSlug(slug);
      if (current) return { kind: 'redirect', slug: current };
      throw new NotFoundException(PACKAGE_MESSAGES.notFound);
    }
    const record = await this.packages.findById(id);
    if (!record || !isPubliclyVisible(record, now)) {
      throw new NotFoundException(PACKAGE_MESSAGES.notFound);
    }
    return { kind: 'package', package: await this.view(record, now) };
  }

  private async view(record: PackageRecord, now: Date): Promise<PublicPackageDetail> {
    const full = await this.detail.view(record);
    const onSale = new Set(
      record.departures
        .filter((departure) => isDepartureOnSale(departure, now))
        .map((departure) => departure.id),
    );
    const forSale = (departureId: string | null) => departureId === null || onSale.has(departureId);
    const fares = full.fares.filter((fare) => forSale(fare.departureId));
    const cabinIds = new Set(fares.map((fare) => fare.cabinCategoryId));
    const variantIds = new Set(fares.flatMap((fare) => (fare.variantId ? [fare.variantId] : [])));

    const [ports, region] = await Promise.all([
      this.catalogs.portsByIds(
        record.itineraryDays.flatMap((day) => (day.portId ? [day.portId] : [])),
      ),
      this.destinations.publicRegions([record.regionId]),
    ]);
    const portImages = await this.media.findViews(
      [...ports.values()].flatMap((port) => (port.imageMediaId ? [port.imageMediaId] : [])),
    );

    return {
      slug: full.slug,
      title: full.title,
      summary: full.summary,
      description: full.description,
      durationDays: full.durationDays,
      durationNights: full.durationNights,
      badges: full.badges,
      metaTitle: full.metaTitle,
      metaDescription: full.metaDescription,
      cover: toPublicImage(full.cover ?? full.ship.cover),
      brochureUrl: full.pdf?.url ?? full.pdfUrl,
      region: {
        slug: region.get(record.regionId)?.slug ?? '',
        name: full.region.name,
      },
      specialEvent: full.specialEvent?.name ?? null,
      departurePort: { name: full.departurePort.name, countryCode: full.departurePort.countryCode },
      ship: {
        name: full.ship.name,
        cruiseType: full.ship.cruiseType,
        cover: toPublicImage(full.ship.cover),
        yearBuilt: full.ship.yearBuilt,
        yearRenovated: full.ship.yearRenovated,
        tonnage: full.ship.tonnage,
        maxPassengers: full.ship.maxPassengers,
        spaceRatio: full.ship.spaceRatio,
      },
      cruiseLine: {
        id: full.ship.cruiseLine.id,
        name: full.ship.cruiseLine.name,
        logo: toPublicImage(full.ship.cruiseLine.logo),
      },
      minPriceUsd: full.minPriceUsd,
      nextDepartureDate: full.nextDepartureDate,
      dateMode: full.dateMode,
      faresByDeparture: full.faresByDeparture,
      departures: full.departures
        .filter((departure) => onSale.has(departure.id))
        .map((departure) => ({
          id: departure.id,
          departureDate: departure.departureDate,
          returnDate: departure.returnDate,
          priceFromUsd: departure.priceFromUsd,
          taxesUsd: departure.taxesUsd,
        })),
      fareVariants: full.fareVariants.filter((variant) => variantIds.has(variant.id)),
      fares: fares.map((fare) => ({
        departureId: fare.departureId,
        cabinCategoryId: fare.cabinCategoryId,
        variantId: fare.variantId,
        isGuaranteed: fare.isGuaranteed,
        occupancy: fare.occupancy,
        programPriceUsd: fare.programPriceUsd,
        taxesUsd: fare.taxesUsd,
        totalPerPersonUsd: fare.totalPerPersonUsd,
        totalCabinUsd: fare.totalCabinUsd,
        previousPriceUsd: fare.previousPriceUsd,
      })),
      cabinCategories: full.cabinCategories
        .filter((cabin) => cabinIds.has(cabin.id))
        .map((cabin) => ({
          id: cabin.id,
          name: cabin.name,
          description: cabin.description,
          sizeMinM2: cabin.sizeMinM2,
          sizeMaxM2: cabin.sizeMaxM2,
          photo: toPublicImage(cabin.photo),
        })),
      itineraryDays: full.itineraryDays.map((day, index) => {
        const portId = record.itineraryDays[index]?.portId;
        const port = portId ? ports.get(portId) : undefined;
        return {
          dayNumber: index + 1,
          dayType: day.dayType,
          port: day.port ? { name: day.port.name, countryCode: day.port.countryCode } : null,
          arrivalTime: day.arrivalTime,
          departureTime: day.departureTime,
          note: day.note,
          image: toPublicImage(
            day.image ?? (port?.imageMediaId ? portImages.get(port.imageMediaId) : null),
          ),
          description: day.descriptionOverride ?? port?.shortDescription ?? null,
        };
      }),
      includesFlights: full.includesFlights,
      flights: full.flights,
      hotelStays: full.hotelStays.filter((stay) => forSale(stay.departureId)),
      transfers: full.transfers,
      routeMap: toPublicImage(full.routeMap),
      routeMapMobile: toPublicImage(full.routeMapMobile),
      inclusions: full.inclusions.map(({ label, kind, detail }) => ({ label, kind, detail })),
      highlights: full.highlights.map((card) => ({
        title: card.title,
        description: card.description,
        image: toPublicImage(card.image),
      })),
      tips: full.tips,
      conditionsBody: full.conditionsBody,
      cancellationTiers: full.cancellationTiers,
      extras: full.extras.filter((extra) => !extra.variantId || variantIds.has(extra.variantId)),
    };
  }
}
