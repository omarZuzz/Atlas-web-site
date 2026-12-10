import { Inject, Injectable } from '@nestjs/common';
import { SHIP_REPOSITORY, type ShipRecord, type ShipRepository } from '../domain/ship.js';

/** D-36: el selector del paquete solo ofrece barcos activos con al menos una categoría activa. */
@Injectable()
export class ListShipOptionsUseCase {
  constructor(@Inject(SHIP_REPOSITORY) private readonly ships: ShipRepository) {}

  execute(cruiseLineId?: string): Promise<ShipRecord[]> {
    return this.ships.listSelectable(cruiseLineId);
  }
}
