import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Request, Response } from 'express';
import { SESSION_COOKIES } from '@atlas/shared';
import type { Env } from '../../../config/env.schema.js';
import type { Session } from '../domain/session.js';

/**
 * Cookie de sesión del panel (RNF-02): HttpOnly, Secure en producción, SameSite=Lax.
 * Con COOKIE_DOMAIN se comparte entre la API (api.atlastravel.cl) y la web (atlastravel.cl).
 */
@Injectable()
export class SessionCookie {
  private readonly base: CookieOptions;

  constructor(config: ConfigService<Env, true>) {
    const domain = config.get('COOKIE_DOMAIN', { infer: true });
    this.base = {
      httpOnly: true,
      secure: config.get('NODE_ENV', { infer: true }) === 'production',
      sameSite: 'lax',
      path: '/',
      ...(domain ? { domain } : {}),
    };
  }

  read(request: Request): string | undefined {
    const cookies = request.cookies as Record<string, string | undefined> | undefined;
    return cookies?.[SESSION_COOKIES.admin] || undefined;
  }

  /** Sin «Recordarme» es una cookie de navegador (se borra al cerrarlo); con él, dura lo que la sesión. */
  write(response: Response, token: string, session: Session): void {
    response.cookie(SESSION_COOKIES.admin, token, {
      ...this.base,
      ...(session.remember ? { expires: session.expiresAt } : {}),
    });
  }

  clear(response: Response): void {
    response.clearCookie(SESSION_COOKIES.admin, this.base);
  }
}
