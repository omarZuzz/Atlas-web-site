export const MEDIA_MESSAGES = {
  notFound: 'El archivo no existe o ya fue eliminado.',
  inUse: (labels: string[]) =>
    `No se puede eliminar: el archivo se usa en ${labels.length} lugar(es): ${labels.join('; ')}. Reemplázalo ahí antes de eliminarlo.`,
} as const;
