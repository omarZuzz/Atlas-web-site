'use client';

import { useEffect, useState } from 'react';
import type { PackageDetail } from '@atlas/shared';
import { MediaPicker } from '@/components/admin/media/media-picker';
import { packageCopy } from '@/data/package-copy';
import { toRouteDraft, toRouteRequest, type RouteDraft } from './package-travel-state';
import { StepFooter, cardClass, useStepSave } from './use-step-save';

const copy = packageCopy.route;
const same = (a: RouteDraft, b: RouteDraft) =>
  a.map?.id === b.map?.id && a.mobile?.id === b.mobile?.id;

/** Paso 6 (primera parte) · Mapa de la ruta y su versión para celular (HU-CRU-18). */
export function PackageRouteStep({
  initial,
  onDirtyChange,
}: {
  initial: PackageDetail;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const [detail, setDetail] = useState(initial);
  const [saved, setSaved] = useState(() => toRouteDraft(initial));
  const [draft, setDraft] = useState(saved);
  const { saving, status, error, save, clearStatus } = useStepSave(detail.id);

  const dirty = !same(draft, saved);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const change = (patch: Partial<RouteDraft>) => {
    clearStatus();
    setDraft({ ...draft, ...patch });
  };

  async function submit() {
    const next = await save('route', toRouteRequest(draft, detail.updatedAt), copy.saved);
    if (!next) return;
    const nextDraft = toRouteDraft(next);
    setDetail(next);
    setSaved(nextDraft);
    setDraft(nextDraft);
  }

  return (
    <section aria-labelledby="route-title" className={cardClass}>
      <h2 id="route-title" className="text-lg font-bold text-navy">
        {copy.title}
      </h2>
      <p className="text-sm text-gray-600">{copy.intro}</p>
      <MediaPicker
        profile="map"
        label={copy.map}
        value={draft.map}
        onChange={(map) => change({ map })}
      />
      <MediaPicker
        profile="map"
        label={copy.mobile}
        value={draft.mobile}
        onChange={(mobile) => change({ mobile })}
      />
      <p className="text-sm text-gray-600">{copy.later}</p>
      <StepFooter
        saving={saving}
        status={status}
        error={error}
        label={copy.save}
        savingLabel={packageCopy.saving}
        onSave={() => void submit()}
      />
    </section>
  );
}
