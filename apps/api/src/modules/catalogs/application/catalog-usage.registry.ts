import { Injectable } from '@nestjs/common';
import { UsageRegistry } from '../../../shared/usage/usage-registry.js';
import type { CatalogEntity } from '../domain/catalog-usage.js';

/**
 * Servicio público de `catalogs` (D-32): `packages` registra aquí cuántos paquetes usan cada
 * barco, categoría o política, sin que este módulo consulte sus tablas ni lo importe.
 */
@Injectable()
export class CatalogUsageRegistry extends UsageRegistry<CatalogEntity> {}
