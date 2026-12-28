import { Injectable } from '@nestjs/common';
import { UsageRegistry } from '../../../shared/usage/usage-registry.js';
import type { DestinationEntity } from '../domain/destination-usage.js';

/**
 * Servicio público de `destinations`: `packages` registra aquí cuántos paquetes usan cada región o
 * evento (HU-CRU-09 · criterio 1), sin que este módulo consulte sus tablas.
 */
@Injectable()
export class DestinationUsageRegistry extends UsageRegistry<DestinationEntity> {}
