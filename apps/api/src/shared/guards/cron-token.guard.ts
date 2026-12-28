import { createHash, timingSafeEqual } from 'node:crypto';
import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import type { Env } from '../../config/env.schema.js';

export const CRON_TOKEN_HEADER = 'x-cron-token';

const sha256 = (value: string): Buffer => createHash('sha256').update(value).digest();

/**
 * Tareas programadas (D-13): exige el encabezado `X-Cron-Token` igual a `CRON_TOKEN`.
 * Compara en tiempo constante (con hash para igualar largos). Úsalo con @CronEndpoint().
 */
@Injectable()
export class CronTokenGuard implements CanActivate {
  constructor(private readonly config: ConfigService<Env, true>) {}

  canActivate(context: ExecutionContext): boolean {
    const provided = context.switchToHttp().getRequest<Request>().get(CRON_TOKEN_HEADER);
    const expected = this.config.get('CRON_TOKEN', { infer: true });
    if (!provided || !timingSafeEqual(sha256(provided), sha256(expected))) {
      throw new UnauthorizedException('Token de tarea programada inválido.');
    }
    return true;
  }
}
