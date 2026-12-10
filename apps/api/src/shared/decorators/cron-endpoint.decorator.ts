import { applyDecorators, UseGuards } from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';
import { CRON_TOKEN_HEADER, CronTokenGuard } from '../guards/cron-token.guard.js';
import { Public } from './public.decorator.js';

/**
 * Endpoint de tarea programada (`/internal/cron/...`, D-13): sin sesión, pero con el encabezado
 * `X-Cron-Token`. La tarea debe ser idempotente y auditarse como `cron.<tarea>`.
 */
export const CronEndpoint = (): MethodDecorator & ClassDecorator =>
  applyDecorators(
    Public(),
    UseGuards(CronTokenGuard),
    ApiHeader({ name: CRON_TOKEN_HEADER, required: true }),
  );
