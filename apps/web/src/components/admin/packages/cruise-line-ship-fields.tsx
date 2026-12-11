'use client';

import { useEffect, useState } from 'react';
import { ApiRoutes, catalogOptionsResponseSchema, type CatalogOption } from '@atlas/shared';
import { packageCopy as copy } from '@/data/package-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient } from '@/lib/api-client';
import { SelectField } from './select-field';

/**
 * D-59: primero se elige la naviera y luego uno de sus barcos. Al cambiar de naviera se borra el
 * barco y se cargan los de la nueva (solo los seleccionables, D-36).
 */
export function CruiseLineShipFields({
  idPrefix,
  cruiseLines,
  cruiseLineId,
  shipId,
  onCruiseLineChange,
  onShipChange,
  currentShip,
  cruiseLineError,
  shipError,
}: {
  idPrefix: string;
  cruiseLines: CatalogOption[];
  cruiseLineId: string;
  shipId: string;
  onCruiseLineChange: (cruiseLineId: string) => void;
  onShipChange: (shipId: string) => void;
  /** Barco ya guardado: se muestra aunque no esté en el selector (por ejemplo, inactivo). */
  currentShip?: { id: string; name: string; cruiseLineId: string };
  cruiseLineError?: string;
  shipError?: string;
}) {
  // Barcos cargados y la naviera a la que pertenecen: mientras no coincidan, se están cargando.
  const [loaded, setLoaded] = useState<{
    lineId: string;
    ships: CatalogOption[];
    error: string | null;
  }>({ lineId: '', ships: [], error: null });

  useEffect(() => {
    if (!cruiseLineId) return;
    let active = true;
    apiClient
      .get(ApiRoutes.adminShipOptions, {
        schema: catalogOptionsResponseSchema,
        query: { cruiseLineId },
      })
      .then((result) => {
        if (active) setLoaded({ lineId: cruiseLineId, ships: result.data, error: null });
      })
      .catch((caught: unknown) => {
        if (active) setLoaded({ lineId: cruiseLineId, ships: [], error: adminActionError(caught) });
      });
    return () => {
      active = false;
    };
  }, [cruiseLineId]);

  const loading = Boolean(cruiseLineId) && loaded.lineId !== cruiseLineId;
  const ships = cruiseLineId && !loading ? loaded.ships : [];
  const loadError = cruiseLineId && !loading ? loaded.error : null;

  const shipOptions =
    currentShip &&
    currentShip.cruiseLineId === cruiseLineId &&
    !ships.some((ship) => ship.id === currentShip.id)
      ? [{ id: currentShip.id, name: currentShip.name }, ...ships]
      : ships;

  const shipHint = !cruiseLineId
    ? copy.fields.shipNeedsLine
    : loading
      ? copy.fields.shipLoading
      : shipOptions.length === 0
        ? copy.fields.shipNone
        : copy.fields.shipHint;

  return (
    <>
      <SelectField
        id={`${idPrefix}-cruise-line`}
        label={copy.fields.cruiseLine}
        placeholder={copy.fields.cruiseLinePlaceholder}
        options={cruiseLines}
        value={cruiseLineId}
        required
        onChange={(event) => onCruiseLineChange(event.target.value)}
        error={cruiseLineError}
      />
      <SelectField
        id={`${idPrefix}-ship`}
        label={copy.fields.ship}
        placeholder={copy.fields.shipPlaceholder}
        hint={shipHint}
        options={shipOptions}
        value={shipId}
        required
        disabled={!cruiseLineId || loading}
        aria-busy={loading}
        onChange={(event) => onShipChange(event.target.value)}
        error={loadError ?? shipError}
      />
    </>
  );
}
