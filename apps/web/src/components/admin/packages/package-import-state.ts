import {
  PACKAGE_IMPORT_MAX_BYTES,
  PACKAGE_IMPORT_STATUSES,
  type PackageImportReport,
  type PackageImportStatus,
} from '@atlas/shared';

export const PACKAGE_IMPORT_MAX_MB = PACKAGE_IMPORT_MAX_BYTES / (1024 * 1024);

/** Cuántos cruceros hay en cada estado (solo los estados con al menos uno, en orden fijo). */
export const importSummary = (
  report: PackageImportReport,
): { status: PackageImportStatus; count: number }[] =>
  PACKAGE_IMPORT_STATUSES.map((status) => ({
    status,
    count: report.items.filter((item) => item.status === status).length,
  })).filter((entry) => entry.count > 0);

/** Cuántos cruceros se pueden crear después de la revisión. */
export const readyCount = (report: PackageImportReport): number =>
  report.fileErrors.length > 0 ? 0 : report.items.filter((item) => item.status === 'ready').length;

/** Si la revisión o el resultado agrega algo a los catálogos. */
export const hasCatalogChanges = (report: PackageImportReport): boolean =>
  report.catalog.ports.length +
    report.catalog.cabinCategories.length +
    report.catalog.inclusionItems.length >
  0;

/** Revisión rápida antes de subir: el archivo lo valida de verdad la API. */
export const fileProblem = (file: File): 'tooLarge' | 'notExcel' | null => {
  if (!/\.xlsx$/i.test(file.name)) return 'notExcel';
  if (file.size > PACKAGE_IMPORT_MAX_BYTES) return 'tooLarge';
  return null;
};
