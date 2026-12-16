'use client';

import { PUBLIC_PACKAGE_SORTS, type PublicPackageFilters } from '@atlas/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { searchCopy } from '@/data/search-copy';
import { formatMonth } from '@/lib/format';
import {
  clearFilters,
  hasFilters,
  parseSearchParams,
  searchPageHref,
  type SearchFilters as Filters,
} from '@/lib/search-query';

const fieldClass =
  'h-[46px] w-full rounded-field border border-gray-200 bg-white px-4 text-sm text-navy focus:border-navy focus:outline-none';

interface Option {
  value: string;
  label: string;
  disabled?: boolean;
}

function Field({
  name,
  label,
  value,
  all,
  options,
}: {
  name: string;
  label: string;
  value: string | null;
  all?: string;
  options: Option[];
}) {
  return (
    <label className="flex flex-col gap-1.5 text-xs font-bold uppercase tracking-[0.04em] text-gray-600">
      {label}
      <select name={name} defaultValue={value ?? ''} className={fieldClass}>
        {all && <option value="">{all}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * Filtros del buscador: un formulario GET que funciona sin JavaScript; con JavaScript busca al
 * cambiar cualquier filtro y vuelve a la página 1.
 */
export function SearchFilters({
  filters,
  options,
}: {
  filters: Filters;
  options: PublicPackageFilters | null;
}) {
  const router = useRouter();

  const search = (form: HTMLFormElement) => {
    const params: Record<string, string> = {};
    new FormData(form).forEach((value, key) => {
      if (typeof value === 'string') params[key] = value;
    });
    router.push(searchPageHref(parseSearchParams(params)));
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    search(event.currentTarget);
  };

  const regions = options?.regions ?? [];
  const months = options?.months ?? [];
  const cruiseLines = options?.cruiseLines ?? [];
  const cruiseTypes = options?.cruiseTypes ?? [];

  return (
    <form
      // Los select no son controlados: al cambiar la URL (p. ej. "Limpiar filtros") se rearma.
      key={searchPageHref(filters)}
      action="/buscar"
      method="get"
      aria-label={searchCopy.filtersLabel}
      onSubmit={onSubmit}
      onChange={(event) => search(event.currentTarget)}
      className="grid gap-4 rounded-card bg-white p-5 shadow-card sm:grid-cols-2 lg:grid-cols-3 lg:items-end xl:grid-cols-[repeat(5,minmax(0,1fr))_auto]"
    >
      <Field
        name="region"
        label={searchCopy.region.label}
        value={filters.region}
        all={searchCopy.region.all}
        options={regions.map((region) => ({
          value: region.slug,
          label: searchCopy.optionCount(region.name, region.packageCount),
        }))}
      />
      <Field
        name="month"
        label={searchCopy.month.label}
        value={filters.month}
        all={searchCopy.month.all}
        options={months.map((row) => ({
          value: row.month,
          label: searchCopy.optionCount(formatMonth(row.month), row.packageCount),
          disabled: row.packageCount === 0 && row.month !== filters.month,
        }))}
      />
      <Field
        name="cruiseLine"
        label={searchCopy.cruiseLine.label}
        value={filters.cruiseLine}
        all={searchCopy.cruiseLine.all}
        options={cruiseLines.map((line) => ({
          value: line.id,
          label: searchCopy.optionCount(line.name, line.packageCount),
        }))}
      />
      <Field
        name="cruiseType"
        label={searchCopy.cruiseType.label}
        value={filters.cruiseType}
        all={searchCopy.cruiseType.all}
        options={cruiseTypes.map((row) => ({
          value: row.cruiseType,
          label: searchCopy.optionCount(
            searchCopy.cruiseType.options[row.cruiseType],
            row.packageCount,
          ),
        }))}
      />
      <Field
        name="sort"
        label={searchCopy.sort.label}
        value={filters.sort}
        options={PUBLIC_PACKAGE_SORTS.map((sort) => ({
          value: sort,
          label: searchCopy.sort.options[sort],
        }))}
      />
      <div className="flex items-center gap-4 sm:col-span-2 lg:col-span-1 lg:self-end">
        <button
          type="submit"
          className="h-[46px] rounded-pill bg-navy px-7 text-sm font-black text-white transition hover:brightness-110"
        >
          <span className="optical-center">{searchCopy.submit}</span>
        </button>
        {hasFilters(filters) && (
          <Link
            href={searchPageHref(clearFilters(filters))}
            className="whitespace-nowrap text-sm font-bold text-navy underline-offset-4 hover:underline"
          >
            {searchCopy.clear}
          </Link>
        )}
      </div>
    </form>
  );
}
