'use client';

import { useState, type ChangeEvent } from 'react';
import { parseDepartureImport, toBusinessDate, type DepartureImportRow } from '@atlas/shared';
import { packageCopy } from '@/data/package-copy';
import { textAreaClass } from './select-field';

const copy = packageCopy.dates.import;
const cell = 'px-3 py-2 align-top';

/**
 * HU-CRU-12 · criterio 2: importa salidas desde un CSV o una tabla pegada, con vista previa y
 * errores por fila antes de confirmar. Solo se agregan las filas válidas; la API vuelve a validar.
 */
export function DepartureImportPanel({
  packageNights,
  packagePort,
  existingDates,
  isSingle,
  onConfirm,
  onCancel,
}: {
  packageNights: number;
  packagePort: string;
  existingDates: readonly string[];
  isSingle: boolean;
  onConfirm: (rows: DepartureImportRow[]) => void;
  onCancel: () => void;
}) {
  const [text, setText] = useState('');
  const rows = text.trim()
    ? parseDepartureImport(text, {
        today: toBusinessDate(new Date()),
        packageNights,
        packagePort,
        existingDates,
      })
    : [];
  const valid = rows.filter((row) => row.errors.length === 0);

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) setText(await file.text());
  }

  return (
    <section
      aria-labelledby="departure-import-title"
      className="flex flex-col gap-3 rounded-card border border-gray-200 bg-bg-soft p-4"
    >
      <h3 id="departure-import-title" className="font-bold text-navy">
        {copy.title}
      </h3>
      <p className="text-sm text-gray-600">{copy.hint}</p>
      <label className="flex flex-col gap-1 text-[11px] font-bold text-navy-light">
        {copy.textLabel}
        <textarea
          value={text}
          rows={6}
          onChange={(event) => setText(event.target.value)}
          className={`${textAreaClass} bg-white font-mono text-sm`}
        />
      </label>
      <label className="flex flex-col gap-1 text-[11px] font-bold text-navy-light">
        {copy.file}
        <input
          type="file"
          accept=".csv,text/csv,text/plain"
          onChange={(event) => void readFile(event)}
          className="text-sm text-navy"
        />
      </label>
      {rows.length > 0 ? (
        <>
          <h4 className="text-sm font-bold text-navy">{copy.preview}</h4>
          <p role="status" className="text-sm text-gray-600">
            {copy.previewCount(valid.length, rows.length - valid.length)}
          </p>
          {isSingle && valid.length > 1 ? (
            <p className="text-sm text-navy">{copy.singleWarning}</p>
          ) : null}
          <div className="max-h-80 overflow-auto rounded-card bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-600">
                <tr>
                  {Object.values(copy.columns).map((label) => (
                    <th key={label} scope="col" className={cell}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.line} className="border-b border-gray-200/60 last:border-0">
                    <td className={cell}>{row.line}</td>
                    <td className={cell}>{row.nights ?? '—'}</td>
                    <td className={cell}>{row.departureDate ?? '—'}</td>
                    <td className={cell}>{row.port || '—'}</td>
                    <td className={cell}>{row.priceFromUsd ?? '—'}</td>
                    <td className={cell}>
                      {row.errors.length === 0 ? (
                        <span className="text-navy">{copy.ok}</span>
                      ) : (
                        <ul className="text-danger">
                          {row.errors.map((error) => (
                            <li key={error}>{copy.errors[error]}</li>
                          ))}
                        </ul>
                      )}
                      {row.warnings.length > 0 ? (
                        <ul className="text-xs text-gray-600">
                          {row.warnings.map((warning) => (
                            <li key={warning}>{copy.warnings[warning]}</li>
                          ))}
                        </ul>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={valid.length === 0}
          onClick={() => onConfirm(valid)}
          className="rounded-[var(--radius-field)] bg-navy px-4 py-2 text-sm font-bold text-white hover:bg-navy-light disabled:opacity-50"
        >
          {copy.confirm(valid.length)}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-[var(--radius-field)] border border-navy px-4 py-2 text-sm text-navy hover:bg-white"
        >
          {copy.cancel}
        </button>
      </div>
    </section>
  );
}
