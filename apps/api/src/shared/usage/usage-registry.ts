/**
 * Cuántas veces se usa un registro de catálogo (HU-CRU-01 a HU-CRU-09: "un registro usado no se
 * elimina, solo se desactiva"). Lo implementa el módulo dueño de las tablas que lo referencian
 * (p. ej. `packages`), consultando solo sus propias tablas.
 */
export interface UsageProvider<TEntity extends string> {
  countUsages(entity: TEntity, id: string): Promise<number>;
}

/**
 * Registro de proveedores de uso, igual que `MediaUsageRegistry`: el módulo del catálogo lo
 * exporta y los módulos que lo usan registran su proveedor al iniciar. Así no hay dependencias
 * circulares (`packages` depende del catálogo y no al revés).
 */
export class UsageRegistry<TEntity extends string> {
  private readonly providers: UsageProvider<TEntity>[] = [];

  register(provider: UsageProvider<TEntity>): void {
    this.providers.push(provider);
  }

  async count(entity: TEntity, id: string): Promise<number> {
    const counts = await Promise.all(this.providers.map((p) => p.countUsages(entity, id)));
    return counts.reduce((total, value) => total + value, 0);
  }
}
