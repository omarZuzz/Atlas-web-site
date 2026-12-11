import { Inject, Injectable } from '@nestjs/common';
import type {
  CancellationTierInput,
  InclusionKind,
  PackageCabinCategory,
  ShipPreview,
} from '@atlas/shared';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import {
  CABIN_CATEGORY_REPOSITORY,
  type CabinCategoryRepository,
} from '../domain/cabin-category.js';
import {
  CANCELLATION_POLICY_REPOSITORY,
  type CancellationPolicyRecord,
  type CancellationPolicyRepository,
} from '../domain/cancellation-policy.js';
import {
  CRUISE_LINE_REPOSITORY,
  type CruiseLineRecord,
  type CruiseLineRepository,
} from '../domain/cruise-line.js';
import {
  CRUISE_LINE_INCLUSION_REPOSITORY,
  INCLUSION_ITEM_REPOSITORY,
  type CruiseLineInclusionRepository,
  type InclusionItemRepository,
} from '../domain/inclusion-item.js';
import { PORT_REPOSITORY, type PortRepository } from '../domain/port.js';
import { SHIP_REPOSITORY, type ShipRecord, type ShipRepository } from '../domain/ship.js';

/** Barco con lo que el paquete copia al crearse (HU-CRU-10 · criterio 1). */
export interface ShipForPackage {
  id: string;
  name: string;
  cruiseLineId: string;
  cruiseLineName: string;
  /** D-36: activo, de naviera activa y con al menos una categoría activa. */
  selectable: boolean;
  tipsPrepaidPerNightUsd: string | null;
  tipsOnboardPerNightUsd: string | null;
}

export interface PortForPackage {
  id: string;
  name: string;
  countryCode: string;
  isActive: boolean;
}

export interface CruiseLineInclusionForPackage {
  inclusionItemId: string;
  label: string;
  kind: InclusionKind;
  detail: string | null;
}

/** La política activa de la naviera cuyo rango de noches incluye `nights` (D-34). */
export const policyForNights = (
  policies: readonly CancellationPolicyRecord[],
  nights: number,
): CancellationPolicyRecord | null =>
  policies.find(
    (policy) =>
      policy.isActive &&
      (policy.minNights === null || nights >= policy.minNights) &&
      (policy.maxNights === null || nights <= policy.maxNights),
  ) ?? null;

/**
 * Servicio público de `catalogs` para `packages`: lee barcos, puertos, políticas e ítems sin que
 * `packages` consulte las tablas de catálogos (AGENTS.md §2).
 */
@Injectable()
export class CatalogLookupService {
  constructor(
    @Inject(SHIP_REPOSITORY) private readonly ships: ShipRepository,
    @Inject(CRUISE_LINE_REPOSITORY) private readonly lines: CruiseLineRepository,
    @Inject(PORT_REPOSITORY) private readonly ports: PortRepository,
    @Inject(CANCELLATION_POLICY_REPOSITORY)
    private readonly policies: CancellationPolicyRepository,
    @Inject(INCLUSION_ITEM_REPOSITORY) private readonly items: InclusionItemRepository,
    @Inject(CRUISE_LINE_INCLUSION_REPOSITORY)
    private readonly lineInclusions: CruiseLineInclusionRepository,
    @Inject(CABIN_CATEGORY_REPOSITORY) private readonly cabins: CabinCategoryRepository,
    private readonly media: MediaLookupService,
  ) {}

  async shipForPackage(id: string): Promise<ShipForPackage | null> {
    const ship = await this.ships.findById(id);
    if (!ship) return null;
    const line = await this.lines.findById(ship.cruiseLineId);
    return {
      id: ship.id,
      name: ship.name,
      cruiseLineId: ship.cruiseLineId,
      cruiseLineName: ship.cruiseLineName,
      selectable: ship.isActive && ship.cruiseLineActive && ship.activeCabinCategoryCount > 0,
      tipsPrepaidPerNightUsd: line?.tipsPrepaidPerNightUsd ?? null,
      tipsOnboardPerNightUsd: line?.tipsOnboardPerNightUsd ?? null,
    };
  }

  async shipPreview(id: string): Promise<ShipPreview | null> {
    const ship = await this.ships.findById(id);
    if (!ship) return null;
    const line = await this.lines.findById(ship.cruiseLineId);
    return (await this.previews([ship], line ? [line] : []))[0] ?? null;
  }

  /** Nombre del barco y de su naviera, para listados. */
  async shipNames(
    ids: readonly string[],
  ): Promise<Map<string, { name: string; cruiseLineName: string }>> {
    const unique = [...new Set(ids)];
    const ships = await Promise.all(unique.map((id) => this.ships.findById(id)));
    return new Map(
      ships.flatMap((ship) =>
        ship ? [[ship.id, { name: ship.name, cruiseLineName: ship.cruiseLineName }] as const] : [],
      ),
    );
  }

  /** HU-CRU-24: barcos de la naviera, para filtrar el listado de paquetes. */
  shipIdsOfCruiseLine(cruiseLineId: string): Promise<string[]> {
    return this.ships.idsByCruiseLine(cruiseLineId);
  }

  async port(id: string): Promise<PortForPackage | null> {
    const port = await this.ports.findById(id);
    return port
      ? { id: port.id, name: port.name, countryCode: port.countryCode, isActive: port.isActive }
      : null;
  }

  async cancellationPolicyFor(
    cruiseLineId: string,
    nights: number,
  ): Promise<{ policyId: string; tiers: CancellationTierInput[] } | null> {
    const policy = policyForNights(await this.policies.listByCruiseLine(cruiseLineId), nights);
    return policy ? { policyId: policy.id, tiers: policy.tiers } : null;
  }

  /** D-35: ítems habituales activos de la naviera, en su orden. */
  async cruiseLineInclusions(cruiseLineId: string): Promise<CruiseLineInclusionForPackage[]> {
    const rows = await this.lineInclusions.listByCruiseLine(cruiseLineId);
    const items = new Map(
      (await this.items.findManyByIds(rows.map((row) => row.inclusionItemId))).map((item) => [
        item.id,
        item,
      ]),
    );
    return rows.flatMap((row) => {
      const item = items.get(row.inclusionItemId);
      return item?.isActive ? [{ ...row, label: item.label }] : [];
    });
  }

  /** HU-CRU-13 · criterio 3: categorías del barco (activas e inactivas), en su orden, con su foto. */
  async cabinCategories(shipId: string): Promise<PackageCabinCategory[]> {
    const rows = await this.cabins.listByShip(shipId);
    const photos = await this.media.findViews(
      rows.flatMap((row) => (row.mediaId ? [row.mediaId] : [])),
    );
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      sizeMinM2: row.sizeMinM2,
      sizeMaxM2: row.sizeMaxM2,
      photo: row.mediaId ? (photos.get(row.mediaId) ?? null) : null,
      isActive: row.isActive,
    }));
  }

  /** HU-CRU-19: ítems pedidos con su texto y si siguen activos. */
  async inclusionItemStates(
    ids: readonly string[],
  ): Promise<Map<string, { label: string; isActive: boolean }>> {
    const items = await this.items.findManyByIds([...new Set(ids)]);
    return new Map(items.map((item) => [item.id, { label: item.label, isActive: item.isActive }]));
  }

  async inclusionLabels(ids: readonly string[]): Promise<Map<string, string>> {
    const items = await this.items.findManyByIds([...new Set(ids)]);
    return new Map(items.map((item) => [item.id, item.label]));
  }

  private async previews(
    ships: readonly ShipRecord[],
    lines: readonly CruiseLineRecord[],
  ): Promise<ShipPreview[]> {
    const lineById = new Map(lines.map((line) => [line.id, line]));
    const coverIds = ships.flatMap((ship) => {
      const cover = ship.images.find((image) => image.isCover) ?? ship.images[0];
      return cover ? [cover.mediaId] : [];
    });
    const views = await this.media.findViews([
      ...coverIds,
      ...lines.map((line) => line.logoMediaId),
    ]);
    return ships.map((ship) => {
      const line = lineById.get(ship.cruiseLineId);
      const cover = ship.images.find((image) => image.isCover) ?? ship.images[0];
      return {
        id: ship.id,
        name: ship.name,
        cruiseLine: {
          id: ship.cruiseLineId,
          name: ship.cruiseLineName,
          logo: line ? (views.get(line.logoMediaId) ?? null) : null,
        },
        cover: cover ? (views.get(cover.mediaId) ?? null) : null,
        yearBuilt: ship.yearBuilt,
        yearRenovated: ship.yearRenovated,
        tonnage: ship.tonnage,
        maxPassengers: ship.maxPassengers,
        spaceRatio: ship.spaceRatio,
        isActive: ship.isActive,
      };
    });
  }
}
