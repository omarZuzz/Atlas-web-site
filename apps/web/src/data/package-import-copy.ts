import type { PackageImportStatus } from '@atlas/shared';

/** HU-CRU-54 · Importar cruceros desde la plantilla de Excel (D-87). */
export const packageImportCopy = {
  metaTitle: 'Importar cruceros',
  eyebrow: 'Paquetes',
  title: 'Importar cruceros desde Excel',
  intro:
    'Descarga la plantilla, complétala (a mano o con una IA a partir del PDF de la naviera) y súbela. Primero revisamos el archivo sin guardar nada; después creas los cruceros, que quedan Inactivos para que los revises, les agregues las fotos y los publiques.',
  openButton: 'Importar desde Excel',
  forbidden: 'No tienes permiso para crear paquetes.',
  template: {
    title: '1. Descarga la plantilla',
    hint: 'La hoja "Instrucciones" explica cada columna e incluye un texto listo para pedirle a una IA que la complete desde el PDF.',
    button: 'Descargar plantilla',
    downloading: 'Descargando…',
    error: 'No pudimos descargar la plantilla. Intenta nuevamente.',
  },
  upload: {
    title: '2. Sube el Excel completo',
    hint: (maxMb: number, maxPackages: number) =>
      `Archivo .xlsx de hasta ${maxMb} MB y ${maxPackages} cruceros. La naviera y el barco deben existir en Catálogos. Un crucero cuyo código ya existe se salta, nunca se reemplaza.`,
    label: 'Archivo de Excel',
    checking: 'Revisando el archivo…',
    tooLarge: (maxMb: number) => `El archivo pesa más de ${maxMb} MB.`,
    notExcel: 'Elige un archivo de Excel (.xlsx).',
  },
  report: {
    previewTitle: '3. Revisión del archivo',
    resultTitle: 'Resultado',
    fileErrorsTitle: 'El archivo tiene problemas que impiden importarlo:',
    summary: {
      ready: (n: number) => `${n} listo(s) para crear`,
      created: (n: number) => `${n} creado(s)`,
      skipped: (n: number) => `${n} ya existe(n) y se salta(n)`,
      error: (n: number) => `${n} con errores`,
    },
    columns: { row: 'Fila', code: 'Código', title: 'Título', status: 'Estado', detail: 'Detalle' },
    statuses: {
      ready: 'Listo',
      created: 'Creado',
      skipped: 'Ya existe',
      error: 'Con errores',
    } satisfies Record<PackageImportStatus, string>,
    open: (title: string) => `Abrir ${title}`,
    openShort: 'Abrir',
    catalogPreviewTitle: 'Al crear se agregarán a los catálogos:',
    catalogResultTitle: 'Se agregaron a los catálogos:',
    catalog: {
      ports: 'Puertos',
      cabinCategories: 'Categorías de cabina',
      inclusionItems: 'Ítems de "Incluye"',
    },
    portsWithoutPhoto:
      'Los puertos nuevos se crean sin foto. Súbela en Catálogos → Puertos para que se vea en la ficha del crucero.',
    portsLink: 'Ir a Puertos',
    errorsNote:
      'Los cruceros con errores no se crean. Corrige el Excel y vuelve a subirlo: los que ya se hayan creado se saltarán.',
    create: (n: number) => `Crear ${n} crucero(s)`,
    creating: 'Creando cruceros…',
    another: 'Importar otro archivo',
    nothingToCreate: 'No hay cruceros listos para crear.',
    createdNote:
      'Los cruceros quedaron Inactivos. Agrégales las fotos y publícalos desde su ficha.',
  },
} as const;
