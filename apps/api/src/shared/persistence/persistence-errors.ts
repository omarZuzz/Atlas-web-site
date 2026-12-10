/**
 * Errores de persistencia sin depender de Prisma, para que los casos de uso los traduzcan a
 * mensajes claros. Los lanzan los repositorios de `infrastructure/`.
 */

/** Se violó una restricción única (carrera entre la verificación y el guardado). */
export class DuplicateEntryError extends Error {
  constructor(readonly fields: readonly string[]) {
    super(`Valor duplicado en ${fields.join(', ') || 'una restricción única'}`);
    this.name = 'DuplicateEntryError';
  }
}

/** Otra tabla todavía referencia el registro (llave foránea RESTRICT). */
export class ReferencedEntryError extends Error {
  constructor() {
    super('El registro está referenciado por otra tabla');
    this.name = 'ReferencedEntryError';
  }
}
