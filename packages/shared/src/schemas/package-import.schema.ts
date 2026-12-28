import { z } from 'zod';

/**
 * HU-CRU-54 · Importar cruceros desde una plantilla de Excel (D-87). El archivo se revisa primero
 * (`preview`, no guarda nada) y después se crea (`create`): cada crucero queda Inactivo.
 */
export const PACKAGE_IMPORT_MAX_BYTES = 5 * 1024 * 1024;
export const PACKAGE_IMPORT_MAX_PACKAGES = 50;

export const PACKAGE_IMPORT_MODES = ['preview', 'create'] as const;
export type PackageImportMode = (typeof PACKAGE_IMPORT_MODES)[number];

/**
 * `ready`: se puede crear (solo en la revisión). `created`: se creó. `skipped`: ya existe un
 * crucero con ese código y no se toca. `error`: no se crea; `messages` dice por qué.
 */
export const PACKAGE_IMPORT_STATUSES = ['ready', 'created', 'skipped', 'error'] as const;
export type PackageImportStatus = (typeof PACKAGE_IMPORT_STATUSES)[number];

export const packageImportItemSchema = z.object({
  code: z.string(),
  title: z.string(),
  /** Fila de la hoja "Cruceros". */
  row: z.number().int(),
  status: z.enum(PACKAGE_IMPORT_STATUSES),
  packageId: z.string().nullable(),
  messages: z.array(z.string()),
});
export type PackageImportItem = z.infer<typeof packageImportItemSchema>;

/** Lo que se crea (o se creó) en los catálogos, sin repetir. */
export const packageImportCatalogSchema = z.object({
  ports: z.array(z.string()),
  cabinCategories: z.array(z.string()),
  inclusionItems: z.array(z.string()),
});
export type PackageImportCatalog = z.infer<typeof packageImportCatalogSchema>;

export const packageImportReportSchema = z.object({
  mode: z.enum(PACKAGE_IMPORT_MODES),
  /** Problemas del archivo completo (hoja o columna que falta, demasiados cruceros…). */
  fileErrors: z.array(z.string()),
  items: z.array(packageImportItemSchema),
  catalog: packageImportCatalogSchema,
});
export type PackageImportReport = z.infer<typeof packageImportReportSchema>;
