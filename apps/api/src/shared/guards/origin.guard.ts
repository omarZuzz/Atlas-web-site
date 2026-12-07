import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import type { Env } from '../../config/env.schema.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const originOf = (value: string | undefined): string | null => {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
};

/**
 * RNF-03 · Protección CSRF por verificación de Origin.
 * Toda petición que cambia datos y viene de un navegador (trae Origin o Referer) debe originarse
 * en el mismo dominio de la API o en uno de CORS_ORIGINS. Sin esas cabeceras no hay navegador
 * (y por lo tanto no hay cookie que robar), así que se deja pasar.
 */
@Injectable()
export class OriginGuard implements CanActivate {
  private readonly allowed: Set<string>;

  constructor(config: ConfigService<Env, true>) {
    this.allowed = new Set(config.get('CORS_ORIGINS', { infer: true }));
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (SAFE_METHODS.has(request.method)) return true;

    const origin = originOf(request.get('origin')) ?? originOf(request.get('referer'));
    if (!origin) return true;

    const sameOrigin = `${request.protocol}://${request.get('host') ?? ''}`;
    if (origin === sameOrigin || this.allowed.has(origin)) return true;

    throw new ForbiddenException('Origen no permitido');
  }
}
