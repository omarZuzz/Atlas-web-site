'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { ApiRoutes, shipPreviewSchema, type ShipPreview } from '@atlas/shared';
import { packageCopy } from '@/data/package-copy';
import { apiClient } from '@/lib/api-client';
import { mediaUrl } from '@/lib/media-url';

const copy = packageCopy.ship;
const thousands = new Intl.NumberFormat('es-CL');

/** HU-CRU-10 · criterio 1: naviera, logo, portada y ficha técnica del barco elegido. */
export function ShipPreviewCard({ shipId, initial }: { shipId: string; initial?: ShipPreview }) {
  const [loaded, setLoaded] = useState<{ id: string; preview: ShipPreview | null } | null>(
    initial ? { id: initial.id, preview: initial } : null,
  );
  const preview = loaded?.id === shipId ? loaded.preview : null;
  const loading = Boolean(shipId) && loaded?.id !== shipId;

  useEffect(() => {
    if (!shipId || loaded?.id === shipId) return;
    let cancelled = false;
    apiClient
      .get(`${ApiRoutes.adminShips}/${encodeURIComponent(shipId)}/preview`, {
        schema: shipPreviewSchema,
      })
      .then((result) => {
        if (!cancelled) setLoaded({ id: shipId, preview: result });
      })
      .catch(() => {
        if (!cancelled) setLoaded({ id: shipId, preview: null });
      });
    return () => {
      cancelled = true;
    };
  }, [shipId, loaded?.id]);

  if (!shipId) return null;
  if (loading) {
    return (
      <p role="status" className="text-sm text-gray-600">
        {copy.loading}
      </p>
    );
  }
  if (!preview) {
    return (
      <p role="alert" className="text-sm text-danger">
        {copy.error}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-[var(--radius-field)] border border-gray-200 p-4 sm:flex-row">
      {preview.cover ? (
        // Vienen de la API (otro origen); `images.unoptimized` evita procesarlas en cPanel.
        <Image
          src={mediaUrl(preview.cover.url)}
          alt={preview.cover.altText ?? copy.coverAlt(preview.name)}
          width={240}
          height={150}
          className="h-[150px] w-[240px] rounded-[var(--radius-field)] bg-bg-soft object-cover"
        />
      ) : null}
      <div className="flex flex-col gap-1 text-sm text-navy">
        <div className="flex items-center gap-2">
          {preview.cruiseLine.logo ? (
            <Image
              src={mediaUrl(preview.cruiseLine.logo.url)}
              alt={copy.logoAlt(preview.cruiseLine.name)}
              width={64}
              height={32}
              className="h-8 w-16 object-contain"
            />
          ) : null}
          <span className="font-bold">{preview.cruiseLine.name}</span>
        </div>
        <span className="text-lg font-bold">{preview.name}</span>
        <span>{copy.cruiseType[preview.cruiseType]}</span>
        <span>{copy.year(preview.yearBuilt, preview.yearRenovated)}</span>
        <span>
          {preview.tonnage !== null
            ? `${copy.tonnage(thousands.format(preview.tonnage))} · `
            : null}
          {copy.passengers(thousands.format(preview.maxPassengers))}
        </span>
        {preview.spaceRatio !== null ? <span>{copy.ratio(preview.spaceRatio)}</span> : null}
      </div>
    </div>
  );
}
