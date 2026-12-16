import { Inject, Injectable } from '@nestjs/common';
import { normalizeForSearch, type InclusionKind } from '@atlas/shared';
import type { ActorContext } from '../../../shared/http/request-context.js';
import {
  CABIN_CATEGORY_REPOSITORY,
  type CabinCategoryRepository,
} from '../domain/cabin-category.js';
import { CRUISE_LINE_REPOSITORY, type CruiseLineRepository } from '../domain/cruise-line.js';
import {
  INCLUSION_ITEM_REPOSITORY,
  type InclusionItemRepository,
} from '../domain/inclusion-item.js';
import { PORT_REPOSITORY, type PortRepository } from '../domain/port.js';
import { SHIP_REPOSITORY, type ShipRepository } from '../domain/ship.js';
import { CreateCabinCategoryUseCase } from './create-cabin-category.use-case.js';
import { CreatePortUseCase } from './create-port.use-case.js';
import { QuickCreateInclusionItemUseCase } from './quick-create-inclusion-item.use-case.js';

export interface ImportCatalogRef {
  id: string;
  name: string;
  isActive: boolean;
}

export interface ImportShipRef extends ImportCatalogRef {
  /** D-36: el paquete solo acepta barcos con al menos una categoría activa. */
  hasActiveCabins: boolean;
}

export interface ImportPortRef extends ImportCatalogRef {
  countryCode: string;
}

/** Más de un puerto activo con ese nombre: hace falta el país para elegir. */
export const AMBIGUOUS_PORT = 'ambiguous' as const;

const same = (a: string, b: string): boolean => normalizeForSearch(a) === normalizeForSearch(b);

/**
 * HU-CRU-54 · Servicio público de `catalogs` para importar cruceros desde Excel: busca por nombre
 * y crea puertos, categorías de cabina e ítems con los mismos casos de uso (y auditoría) del panel.
 * `packages` lo usa sin consultar las tablas de catálogos (AGENTS.md §2).
 */
@Injectable()
export class CatalogImportService {
  constructor(
    @Inject(CRUISE_LINE_REPOSITORY) private readonly lines: CruiseLineRepository,
    @Inject(SHIP_REPOSITORY) private readonly ships: ShipRepository,
    @Inject(PORT_REPOSITORY) private readonly ports: PortRepository,
    @Inject(CABIN_CATEGORY_REPOSITORY) private readonly cabins: CabinCategoryRepository,
    @Inject(INCLUSION_ITEM_REPOSITORY) private readonly items: InclusionItemRepository,
    private readonly createPortUseCase: CreatePortUseCase,
    private readonly createCabinUseCase: CreateCabinCategoryUseCase,
    private readonly createItemUseCase: QuickCreateInclusionItemUseCase,
  ) {}

  /** Naviera activa con ese nombre (sin mayúsculas ni tildes). */
  async cruiseLineByName(name: string): Promise<ImportCatalogRef | null> {
    const line = (await this.lines.listActive()).find((row) => same(row.name, name));
    return line ? { id: line.id, name: line.name, isActive: line.isActive } : null;
  }

  /** Barco de la naviera con ese nombre, activo o no (el llamador decide). */
  async shipByName(cruiseLineId: string, name: string): Promise<ImportShipRef | null> {
    for (const id of await this.ships.idsByCruiseLine(cruiseLineId)) {
      const ship = await this.ships.findById(id);
      if (!ship || !same(ship.name, name)) continue;
      const cabins = await this.cabins.listByShip(ship.id);
      return {
        id: ship.id,
        name: ship.name,
        isActive: ship.isActive,
        hasActiveCabins: cabins.some((cabin) => cabin.isActive),
      };
    }
    return null;
  }

  /** Puerto activo con ese nombre; con país, solo de ese país. */
  async portByName(
    name: string,
    countryCode: string | null,
  ): Promise<ImportPortRef | typeof AMBIGUOUS_PORT | null> {
    const matches = (await this.ports.suggest(name, 50)).filter(
      (port) =>
        same(port.name, name) &&
        (countryCode === null || port.countryCode === countryCode.toUpperCase()),
    );
    if (matches.length > 1) return AMBIGUOUS_PORT;
    const port = matches[0];
    return port
      ? { id: port.id, name: port.name, countryCode: port.countryCode, isActive: port.isActive }
      : null;
  }

  async cabinCategories(shipId: string): Promise<ImportCatalogRef[]> {
    return (await this.cabins.listByShip(shipId)).map((cabin) => ({
      id: cabin.id,
      name: cabin.name,
      isActive: cabin.isActive,
    }));
  }

  async inclusionItemByLabel(label: string): Promise<ImportCatalogRef | null> {
    const item = await this.items.findByLabel(label.trim());
    return item ? { id: item.id, name: item.label, isActive: item.isActive } : null;
  }

  /** D-88: sin fotos; el informe pide subirlas en Catálogos → Puertos. */
  async createPort(name: string, countryCode: string, actor: ActorContext): Promise<string> {
    const port = await this.createPortUseCase.execute(
      { name, countryCode, shortDescription: null, mapUrl: null, mediaIds: [] },
      actor,
      true,
    );
    return port.id;
  }

  async createCabinCategory(shipId: string, name: string, actor: ActorContext): Promise<string> {
    const cabin = await this.createCabinUseCase.execute(
      shipId,
      { name, description: null, sizeMinM2: null, sizeMaxM2: null, mediaId: null },
      actor,
    );
    return cabin.id;
  }

  /** HU-CRU-07: si el texto ya existe se usa ese (no se duplica). */
  async createInclusionItem(
    label: string,
    kind: InclusionKind,
    actor: ActorContext,
  ): Promise<string> {
    const result = await this.createItemUseCase.execute(
      { label, icon: null, suggestedType: kind },
      actor,
    );
    return result.item.id;
  }
}
