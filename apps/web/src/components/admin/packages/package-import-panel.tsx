'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import {
  ApiRoutes,
  PACKAGE_IMPORT_MAX_PACKAGES,
  packageImportReportSchema,
  type PackageImportMode,
  type PackageImportReport,
} from '@atlas/shared';
import { packageImportCopy as copy } from '@/data/package-import-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient, buildUrl } from '@/lib/api-client';
import {
  PACKAGE_IMPORT_MAX_MB,
  fileProblem,
  hasCatalogChanges,
  importSummary,
  readyCount,
} from './package-import-state';

const TEMPLATE_FILE_NAME = 'plantilla-cruceros-atlas.xlsx';
const cell = 'px-3 py-2 align-top';
const primaryButton =
  'rounded-[var(--radius-field)] bg-navy px-4 py-2 text-sm font-bold text-white hover:bg-navy-light disabled:opacity-50';
const secondaryButton =
  'rounded-[var(--radius-field)] border border-navy px-4 py-2 text-sm font-bold text-navy hover:bg-navy-50 disabled:opacity-50';

/** Descarga la plantilla con la sesión del panel y la entrega al navegador como archivo. */
async function downloadTemplate(): Promise<void> {
  const response = await fetch(buildUrl(ApiRoutes.adminPackageImportTemplate), {
    credentials: 'include',
  });
  if (!response.ok) throw new Error(`La API respondió ${response.status}`);
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = TEMPLATE_FILE_NAME;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * HU-CRU-54 · Importa cruceros desde la plantilla de Excel (D-87): descarga de la plantilla,
 * revisión del archivo sin guardar nada y creación de los cruceros listos (quedan Inactivos).
 */
export function PackageImportPanel() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [report, setReport] = useState<PackageImportReport | null>(null);
  const [busy, setBusy] = useState<'template' | PackageImportMode | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function getTemplate() {
    setError(null);
    setBusy('template');
    try {
      await downloadTemplate();
    } catch {
      setError(copy.template.error);
    } finally {
      setBusy(null);
    }
  }

  async function send(selected: File, mode: PackageImportMode) {
    const form = new FormData();
    form.append('mode', mode);
    form.append('file', selected);
    setError(null);
    setBusy(mode);
    try {
      setReport(
        await apiClient.post(ApiRoutes.adminPackageImport, {
          schema: packageImportReportSchema,
          formData: form,
        }),
      );
    } catch (caught) {
      setError(adminActionError(caught));
    } finally {
      setBusy(null);
    }
  }

  function choose(selected: File | undefined) {
    setReport(null);
    setFile(null);
    setError(null);
    if (!selected) return;
    const problem = fileProblem(selected);
    if (problem) {
      setError(
        problem === 'tooLarge' ? copy.upload.tooLarge(PACKAGE_IMPORT_MAX_MB) : copy.upload.notExcel,
      );
      if (fileInput.current) fileInput.current.value = '';
      return;
    }
    setFile(selected);
    void send(selected, 'preview');
  }

  function reset() {
    setReport(null);
    setFile(null);
    setError(null);
    if (fileInput.current) fileInput.current.value = '';
  }

  const created = report?.mode === 'create';
  const ready = report ? readyCount(report) : 0;

  return (
    <div className="flex flex-col gap-6">
      <section
        aria-labelledby="import-template-title"
        className="flex flex-col gap-3 rounded-card bg-white p-6 shadow-card"
      >
        <h2 id="import-template-title" className="font-bold text-navy">
          {copy.template.title}
        </h2>
        <p className="text-sm text-gray-600">{copy.template.hint}</p>
        <div>
          <button
            type="button"
            onClick={() => void getTemplate()}
            disabled={busy !== null}
            className={secondaryButton}
          >
            {busy === 'template' ? copy.template.downloading : copy.template.button}
          </button>
        </div>
      </section>

      <section
        aria-labelledby="import-upload-title"
        className="flex flex-col gap-3 rounded-card bg-white p-6 shadow-card"
      >
        <h2 id="import-upload-title" className="font-bold text-navy">
          {copy.upload.title}
        </h2>
        <p className="text-sm text-gray-600">
          {copy.upload.hint(PACKAGE_IMPORT_MAX_MB, PACKAGE_IMPORT_MAX_PACKAGES)}
        </p>
        <label className="flex flex-col gap-1 text-[11px] font-bold text-navy-light">
          {copy.upload.label}
          <input
            ref={fileInput}
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            disabled={busy !== null || created}
            onChange={(event) => choose(event.target.files?.[0])}
            className="text-sm text-navy"
          />
        </label>
        {busy === 'preview' ? (
          <p role="status" className="text-sm text-gray-600">
            {copy.upload.checking}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}
      </section>

      {report ? (
        <section
          aria-labelledby="import-report-title"
          className="flex flex-col gap-4 rounded-card bg-white p-6 shadow-card"
        >
          <h2 id="import-report-title" className="font-bold text-navy">
            {created ? copy.report.resultTitle : copy.report.previewTitle}
          </h2>

          {report.fileErrors.length > 0 ? (
            <div role="alert" className="flex flex-col gap-2 text-sm text-danger">
              <p className="font-bold">{copy.report.fileErrorsTitle}</p>
              <ul className="list-disc pl-5">
                {report.fileErrors.map((problem) => (
                  <li key={problem}>{problem}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {report.items.length > 0 ? (
            <>
              <p role="status" className="text-sm text-navy">
                {importSummary(report)
                  .map(({ status, count }) => copy.report.summary[status](count))
                  .join(' · ')}
              </p>
              <div className="max-h-[32rem] overflow-auto rounded-card border border-gray-200">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-600">
                    <tr>
                      {Object.values(copy.report.columns).map((label) => (
                        <th key={label} scope="col" className={cell}>
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {report.items.map((item) => (
                      <tr
                        key={`${item.row}-${item.code}`}
                        className="border-b border-gray-200/60 last:border-0"
                      >
                        <td className={cell}>{item.row}</td>
                        <td className={`${cell} font-mono text-xs`}>{item.code || '—'}</td>
                        <td className={cell}>{item.title || '—'}</td>
                        <td
                          className={`${cell} font-bold ${item.status === 'error' ? 'text-danger' : 'text-navy'}`}
                        >
                          {copy.report.statuses[item.status]}
                        </td>
                        <td className={cell}>
                          {item.messages.length > 0 ? (
                            <ul className="flex flex-col gap-1">
                              {item.messages.map((message) => (
                                <li key={message}>{message}</li>
                              ))}
                            </ul>
                          ) : null}
                          {item.packageId ? (
                            <Link
                              href={`/admin/paquetes/${item.packageId}`}
                              aria-label={copy.report.open(item.title)}
                              className="text-navy underline"
                            >
                              {copy.report.openShort}
                            </Link>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}

          {hasCatalogChanges(report) ? (
            <div className="flex flex-col gap-2 rounded-card bg-bg-soft p-4 text-sm text-navy">
              <p className="font-bold">
                {created ? copy.report.catalogResultTitle : copy.report.catalogPreviewTitle}
              </p>
              <ul className="list-disc pl-5">
                {(['ports', 'cabinCategories', 'inclusionItems'] as const)
                  .filter((key) => report.catalog[key].length > 0)
                  .map((key) => (
                    <li key={key}>
                      {copy.report.catalog[key]}: {report.catalog[key].join(', ')}
                    </li>
                  ))}
              </ul>
              {report.catalog.ports.length > 0 ? (
                <p>
                  {copy.report.portsWithoutPhoto}{' '}
                  {created ? (
                    <Link href="/admin/catalogos/puertos" className="underline">
                      {copy.report.portsLink}
                    </Link>
                  ) : null}
                </p>
              ) : null}
            </div>
          ) : null}

          {created ? (
            report.items.some((item) => item.status === 'created') ? (
              <p className="text-sm text-gray-600">{copy.report.createdNote}</p>
            ) : null
          ) : report.items.some((item) => item.status === 'error') ? (
            <p className="text-sm text-gray-600">{copy.report.errorsNote}</p>
          ) : null}

          <div className="flex flex-wrap gap-3">
            {!created && file ? (
              ready > 0 ? (
                <button
                  type="button"
                  onClick={() => void send(file, 'create')}
                  disabled={busy !== null}
                  className={primaryButton}
                >
                  {busy === 'create' ? copy.report.creating : copy.report.create(ready)}
                </button>
              ) : (
                <p className="text-sm text-gray-600">{copy.report.nothingToCreate}</p>
              )
            ) : null}
            <button
              type="button"
              onClick={reset}
              disabled={busy !== null}
              className={secondaryButton}
            >
              {copy.report.another}
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
