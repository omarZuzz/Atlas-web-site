import { Injectable } from '@nestjs/common';
import type { MediaFile, PublicImage, PublicPackageCard, ShipPreview } from '@atlas/shared';
import { CatalogLookupService } from '../../catalogs/application/catalog-lookup.service.js';
import {
  DestinationLookupService,
  type PublicRegionRef,
} from '../../destinations/application/destination-lookup.service.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import { routePortIds, type PublicPackageSummary } from '../domain/public-package.js';

/** Imagen pública: solo URL, texto alternativo y medidas. */
export const toPublicImage = (file: MediaFile | null | undefined): PublicImage | null =>
  file ? { url: file.url, altText: file.altText, width: file.width, height: file.height } : null;

/** Lo que los catálogos aportan a un grupo de tarjetas. */
export interface PublicCardContext {
  ships: Map<string, ShipPreview>;
  regions: Map<string, PublicRegionRef>;
  covers: Map<string, MediaFile>;
  portNames: Map<string, string>;
}

/**
 * Sitio público (D-77): arma las tarjetas con los nombres de los catálogos, que `packages` lee
 * con sus servicios públicos (AGENTS.md §2).
 */
@Injectable()
export class PublicPackageViews {
  constructor(
    private readonly catalogs: CatalogLookupService,
    private readonly destinations: DestinationLookupService,
    private readonly media: MediaLookupService,
  ) {}

  async context(summaries: readonly PublicPackageSummary[]): Promise<PublicCardContext> {
    const [ships, regions, covers, ports] = await Promise.all([
      this.catalogs.shipPreviews(summaries.map((row) => row.shipId)),
      this.destinations.publicRegions(summaries.map((row) => row.regionId)),
      this.media.findViews(
        summaries.flatMap((row) => (row.coverMediaId ? [row.coverMediaId] : [])),
      ),
      this.catalogs.portsByIds(summaries.flatMap(routePortIds)),
    ]);
    return {
      ships,
      regions,
      covers,
      portNames: new Map([...ports].map(([id, port]) => [id, port.name])),
    };
  }

  async cards(summaries: readonly PublicPackageSummary[]): Promise<PublicPackageCard[]> {
    const context = await this.context(summaries);
    return summaries.map((summary) => this.card(summary, context));
  }

  /** Portada del paquete o, si no tiene, la del barco. */
  cover(summary: PublicPackageSummary, context: PublicCardContext): PublicImage | null {
    const own = summary.coverMediaId ? context.covers.get(summary.coverMediaId) : undefined;
    return toPublicImage(own ?? context.ships.get(summary.shipId)?.cover);
  }

  card(summary: PublicPackageSummary, context: PublicCardContext): PublicPackageCard {
    const ship = context.ships.get(summary.shipId);
    const region = context.regions.get(summary.regionId);
    return {
      slug: summary.slug,
      title: summary.title,
      summary: summary.summary,
      durationDays: summary.durationDays,
      durationNights: summary.durationNights,
      badges: [...summary.badges],
      minPriceUsd: summary.minPriceUsd,
      nextDepartureDate: summary.nextDepartureDate,
      departureDates: [...summary.departureDates],
      cover: this.cover(summary, context),
      cruiseType: ship?.cruiseType ?? 'MARITIME',
      ship: { name: ship?.name ?? '' },
      cruiseLine: {
        id: ship?.cruiseLine.id ?? '',
        name: ship?.cruiseLine.name ?? '',
        logo: toPublicImage(ship?.cruiseLine.logo),
      },
      region: { slug: region?.slug ?? '', name: region?.name ?? '' },
      ports: routePortIds(summary).flatMap((id) => {
        const name = context.portNames.get(id);
        return name ? [name] : [];
      }),
    };
  }
}
