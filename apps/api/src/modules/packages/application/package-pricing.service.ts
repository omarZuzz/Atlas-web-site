import { Inject, Injectable } from '@nestjs/common';
import { toBusinessDate } from '@atlas/shared';
import { PACKAGE_REPOSITORY, type PackageRepository } from '../domain/package.js';

/**
 * `packagePricing.recalculate(packageId)` (HU-CRU-12 · criterio 4): precio "desde" de cada salida
 * con tarifas, `min_price_usd` y `next_departure_date`. Guardar salidas o tarifas ya lo hace dentro
 * de su transacción; este servicio es para las tareas programadas (HU-CRU-31).
 */
@Injectable()
export class PackagePricingService {
  constructor(@Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository) {}

  recalculate(packageId: string, now: Date = new Date()): Promise<void> {
    return this.packages.recalculatePricing(packageId, toBusinessDate(now));
  }
}
