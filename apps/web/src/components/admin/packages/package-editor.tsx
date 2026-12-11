'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import type { CatalogOption, CurrentExchangeRate, PackageDetail } from '@atlas/shared';
import { packageCopy as copy } from '@/data/package-copy';
import { PackageDatesStep } from './package-dates-step';
import { PackageGeneralForm } from './package-general-form';
import { PackageItineraryStep } from './package-itinerary-step';
import { PackageInclusionsStep } from './package-inclusions-step';
import { PackageStepSix } from './package-step-six';
import { PackageScheduleStep } from './package-schedule-step';
import { PackageTermsStep } from './package-terms-step';
import { PackageTravelStep } from './package-travel-step';
import { PACKAGE_STEP_COUNT, stepHref } from './package-steps';

/**
 * EP-CRU-02: formulario de 8 pasos con barra de progreso. Cada paso guarda por su cuenta; al
 * cambiar de paso o cerrar la pestaña con cambios sin guardar, se pide confirmación.
 */
export function PackageEditor({
  detail,
  step,
  cruiseLines,
  regions,
  events,
  canCreatePort,
  canPublish,
  rate,
}: {
  detail: PackageDetail;
  step: number;
  cruiseLines: CatalogOption[];
  regions: CatalogOption[];
  events: CatalogOption[];
  canCreatePort: boolean;
  canPublish: boolean;
  rate: CurrentExchangeRate | null;
}) {
  const [dirty, setDirty] = useState(false);
  const onDirtyChange = useCallback((value: boolean) => setDirty(value), []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const guard = (event: MouseEvent<HTMLAnchorElement>) => {
    if (dirty && !window.confirm(copy.unsaved)) event.preventDefault();
  };

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label={copy.steps.label}>
        <p className="mb-2 text-sm text-gray-600">{copy.steps.current(step, PACKAGE_STEP_COUNT)}</p>
        <div
          aria-hidden="true"
          className="mb-3 h-1.5 w-full max-w-3xl overflow-hidden rounded-pill bg-bg-soft"
        >
          <div
            className="h-full bg-navy"
            style={{ width: `${(step / PACKAGE_STEP_COUNT) * 100}%` }}
          />
        </div>
        <ol className="flex flex-wrap gap-2">
          {copy.steps.names.map((name, index) => {
            const n = index + 1;
            const current = n === step;
            return (
              <li key={name}>
                <Link
                  href={stepHref(detail.id, n)}
                  onClick={guard}
                  aria-current={current ? 'step' : undefined}
                  className={
                    current
                      ? 'block rounded-pill bg-navy px-3 py-1 text-sm font-bold text-white'
                      : 'block rounded-pill bg-white px-3 py-1 text-sm text-navy shadow-card hover:bg-bg-soft'
                  }
                >
                  {n}. {name}
                </Link>
              </li>
            );
          })}
        </ol>
      </nav>
      {step === 1 ? (
        <PackageGeneralForm
          initial={detail}
          cruiseLines={cruiseLines}
          regions={regions}
          events={events}
          canCreatePort={canCreatePort}
          onDirtyChange={onDirtyChange}
        />
      ) : step === 2 ? (
        <PackageDatesStep initial={detail} rate={rate} onDirtyChange={onDirtyChange} />
      ) : step === 3 ? (
        <PackageItineraryStep
          initial={detail}
          canCreatePort={canCreatePort}
          onDirtyChange={onDirtyChange}
        />
      ) : step === 4 ? (
        <PackageTravelStep initial={detail} onDirtyChange={onDirtyChange} />
      ) : step === 5 ? (
        <PackageInclusionsStep initial={detail} onDirtyChange={onDirtyChange} />
      ) : step === 6 ? (
        <PackageStepSix initial={detail} onDirtyChange={onDirtyChange} />
      ) : step === 7 ? (
        <PackageTermsStep initial={detail} onDirtyChange={onDirtyChange} />
      ) : step === 8 ? (
        <PackageScheduleStep
          initial={detail}
          canPublish={canPublish}
          onDirtyChange={onDirtyChange}
        />
      ) : (
        <p className="max-w-3xl rounded-card bg-white p-6 text-gray-600 shadow-card">
          {copy.steps.soon}
        </p>
      )}
    </div>
  );
}
