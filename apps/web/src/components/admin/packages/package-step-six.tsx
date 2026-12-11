'use client';

import { useCallback, useEffect, useState } from 'react';
import type { PackageDetail } from '@atlas/shared';
import { PackageHighlightsSection } from './package-highlights-section';
import { PackageRouteSection } from './package-route-step';

/**
 * Paso 6 · Lo mejor del viaje (HU-CRU-20) y ruta (HU-CRU-18). Las dos secciones guardan por
 * separado y comparten el `updatedAt` del paquete.
 */
export function PackageStepSix({
  initial,
  onDirtyChange,
}: {
  initial: PackageDetail;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const [detail, setDetail] = useState(initial);
  const [dirty, setDirty] = useState({ highlights: false, route: false });
  const onHighlightsDirty = useCallback(
    (value: boolean) => setDirty((current) => ({ ...current, highlights: value })),
    [],
  );
  const onRouteDirty = useCallback(
    (value: boolean) => setDirty((current) => ({ ...current, route: value })),
    [],
  );
  useEffect(() => onDirtyChange(dirty.highlights || dirty.route), [dirty, onDirtyChange]);

  return (
    <div className="flex flex-col gap-5">
      <PackageHighlightsSection
        detail={detail}
        onSaved={setDetail}
        onDirtyChange={onHighlightsDirty}
      />
      <PackageRouteSection detail={detail} onSaved={setDetail} onDirtyChange={onRouteDirty} />
    </div>
  );
}
