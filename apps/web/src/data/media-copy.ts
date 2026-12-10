/**
 * Selector y biblioteca de archivos del panel (HU-CRU-50).
 * TODO(contenido): validar el copy con Atlas.
 */
export const mediaCopy = {
  empty: 'Aún no hay archivo.',
  upload: 'Subir archivo',
  uploading: 'Subiendo…',
  chooseFromLibrary: 'Elegir de la biblioteca',
  replace: 'Cambiar',
  remove: 'Quitar',
  hint: (types: string, maxSize: string) => `${types} · máximo ${maxSize}`,
  squareHint: 'Cuadrada, mínimo 400 × 400 px',
  altText: 'Texto alternativo',
  altTextHint: 'Describe la imagen para quien no puede verla (también ayuda al SEO).',
  altTextSaved: 'Texto alternativo guardado.',
  pdfLink: 'Ver PDF',
  pdfBadge: 'PDF',
  uploaded: (name: string) => `Archivo «${name}» subido.`,
  library: {
    title: 'Biblioteca de archivos',
    search: 'Buscar por nombre o texto alternativo',
    searchButton: 'Buscar',
    close: 'Cerrar',
    loading: 'Cargando archivos…',
    empty: 'No hay archivos que coincidan.',
    select: (name: string) => `Elegir ${name}`,
    previous: 'Anterior',
    next: 'Siguiente',
    page: (page: number, totalPages: number) => `Página ${page} de ${Math.max(totalPages, 1)}`,
    untitled: 'Sin nombre',
  },
  errors: {
    network: 'No pudimos conectar con el servidor. Revisa tu conexión e intenta nuevamente.',
    forbidden: 'No tienes permiso para gestionar archivos.',
    generic: 'No pudimos completar la acción. Intenta nuevamente.',
  },
} as const;
