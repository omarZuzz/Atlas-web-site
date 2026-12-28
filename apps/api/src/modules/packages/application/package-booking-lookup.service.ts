import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { bookableCabins, countryName } from '@atlas/shared';
import {
  PUBLIC_PACKAGE_REPOSITORY,
  type PublicPackageRepository,
} from '../domain/public-package.js';
import { GetPublicPackageUseCase } from './get-public-package.use-case.js';

/** Salida que se puede pre-reservar, con los datos que guarda la solicitud (D-93). */
export interface BookableDeparture {
  packageId: string;
  packageSlug: string;
  packageTitle: string;
  departureId: string;
  departureDate: string;
  returnDate: string;
  /** "Miami, Estados Unidos". */
  departurePort: string;
  nights: number;
  /** Cabinas con tarifa en esa salida. */
  cabins: { id: string; name: string }[];
}

/**
 * Servicio público del módulo packages para `bookings` (D-93): la salida pedida solo vale si el
 * paquete se ve en el sitio y la salida está a la venta, con las mismas reglas que la ficha.
 */
@Injectable()
export class PackageBookingLookupService {
  constructor(
    @Inject(PUBLIC_PACKAGE_REPOSITORY) private readonly publicPackages: PublicPackageRepository,
    private readonly getPublicPackage: GetPublicPackageUseCase,
  ) {}

  async findBookable(
    slug: string,
    departureId: string,
    now: Date = new Date(),
  ): Promise<BookableDeparture | null> {
    const packageId = await this.publicPackages.findIdBySlug(slug);
    if (!packageId) return null;
    let response;
    try {
      response = await this.getPublicPackage.execute(slug, now);
    } catch (error) {
      if (error instanceof NotFoundException) return null;
      throw error;
    }
    if (response.kind !== 'package') return null;
    const detail = response.package;
    const departure = detail.departures.find((item) => item.id === departureId);
    if (!departure) return null;
    return {
      packageId,
      packageSlug: detail.slug,
      packageTitle: detail.title,
      departureId,
      departureDate: departure.departureDate,
      returnDate: departure.returnDate,
      departurePort: `${detail.departurePort.name}, ${countryName(detail.departurePort.countryCode)}`,
      nights: detail.durationNights,
      cabins: bookableCabins(detail.cabinCategories, detail.fares, departureId).map((cabin) => ({
        id: cabin.id,
        name: cabin.name,
      })),
    };
  }
}
