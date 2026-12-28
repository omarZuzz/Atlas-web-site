'use client';

import Link from 'next/link';
import type { ChangeEvent } from 'react';
import type { CatalogOption } from '@atlas/shared';
import { packageCopy } from '@/data/package-copy';
import {
  VALIDITY_PARAMS,
  hasPackageListFilters,
  type PackageListQueryState,
  type ValidityParam,
} from '@/lib/package-list-query';

const copy = packageCopy.list;
const fieldClass =
  'rounded-[var(--radius-field)] border border-gray-200 bg-bg-soft px-3 py-2 text-sm font-normal text-navy outline-none focus:border-navy focus:bg-white disabled:opacity-60';
const labelClass = 'flex flex-col gap-1 text-xs font-bold text-navy-light';

/**
 * HU-CRU-24 · criterio 2: filtros combinables. Es un formulario GET (funciona sin JavaScript);
 * al cambiar la naviera se borra el barco y se envía solo, para cargar sus barcos.
 */
export function PackageListFilters({
  basePath,
  query,
  cruiseLines,
  ships,
  regions,
  events,
}: {
  basePath: string;
  query: PackageListQueryState;
  cruiseLines: readonly CatalogOption[];
  ships: readonly CatalogOption[];
  regions: readonly CatalogOption[];
  events: readonly CatalogOption[];
}) {
  function changeCruiseLine(event: ChangeEvent<HTMLSelectElement>) {
    const form = event.currentTarget.form;
    const ship = form?.elements.namedItem('barco');
    if (ship instanceof HTMLSelectElement) ship.value = '';
    form?.requestSubmit();
  }

  const select = (
    name: string,
    label: string,
    value: string,
    options: readonly CatalogOption[],
    any: string,
  ) => (
    <label className={labelClass}>
      {label}
      <select name={name} defaultValue={value} className={fieldClass}>
        <option value="">{any}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <form
      method="get"
      action={basePath}
      role="search"
      aria-label={copy.filtersLabel}
      className="grid gap-3 rounded-card bg-white p-4 shadow-card sm:grid-cols-2 lg:grid-cols-4"
    >
      {query.tab !== 'todos' ? <input type="hidden" name="pestana" value={query.tab} /> : null}
      <label className={`${labelClass} sm:col-span-2`}>
        {copy.search}
        <input
          type="search"
          name="q"
          defaultValue={query.search}
          placeholder={copy.searchPlaceholder}
          maxLength={100}
          className={fieldClass}
        />
      </label>
      <label className={labelClass}>
        {copy.cruiseLine}
        <select
          name="naviera"
          defaultValue={query.cruiseLineId}
          onChange={changeCruiseLine}
          className={fieldClass}
        >
          <option value="">{copy.anyFem}</option>
          {cruiseLines.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        {copy.ship}
        <select
          name="barco"
          defaultValue={query.shipId}
          disabled={!query.cruiseLineId}
          aria-describedby={query.cruiseLineId ? undefined : 'list-ship-hint'}
          className={fieldClass}
        >
          <option value="">{copy.anyMasc}</option>
          {ships.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
        </select>
        {query.cruiseLineId ? null : (
          <span id="list-ship-hint" className="font-normal text-gray-600">
            {copy.shipNeedsLine}
          </span>
        )}
      </label>
      {select('region', copy.region, query.regionId, regions, copy.anyFem)}
      {select('evento', copy.event, query.specialEventId, events, copy.anyMasc)}
      <label className={labelClass}>
        {copy.validity}
        <select name="vigencia" defaultValue={query.validity} className={fieldClass}>
          <option value="">{copy.anyFem}</option>
          {(Object.keys(VALIDITY_PARAMS) as ValidityParam[]).map((param) => (
            <option key={param} value={param}>
              {copy.validities[VALIDITY_PARAMS[param]]}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className={labelClass}>
          {copy.createdFrom}
          <input type="date" name="desde" defaultValue={query.createdFrom} className={fieldClass} />
        </label>
        <label className={labelClass}>
          {copy.createdTo}
          <input type="date" name="hasta" defaultValue={query.createdTo} className={fieldClass} />
        </label>
      </div>
      <div className="flex flex-wrap items-end gap-3 sm:col-span-2 lg:col-span-4">
        <button
          type="submit"
          className="rounded-[var(--radius-field)] bg-navy px-4 py-2 text-sm font-bold text-white hover:bg-navy-light"
        >
          {copy.submit}
        </button>
        {hasPackageListFilters(query) ? (
          <Link
            href={query.tab === 'todos' ? basePath : `${basePath}?pestana=${query.tab}`}
            className="px-2 py-2 text-sm text-navy underline"
          >
            {copy.clear}
          </Link>
        ) : null}
      </div>
    </form>
  );
}
