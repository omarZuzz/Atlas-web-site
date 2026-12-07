import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { IS_PUBLIC_KEY } from '../../../shared/decorators/public.decorator.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import { AUTH_MESSAGES } from '../application/auth-messages.js';
import { ValidateSessionUseCase } from '../application/validate-session.use-case.js';
import { SessionCookie } from './session-cookie.js';

/**
 * Guard global (HU-AUT-02 · criterio 3): toda ruta exige una sesión válida salvo las marcadas
 * con @Public(). Sin sesión responde 401 en JSON, sin datos.
 */
@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly validateSession: ValidateSessionUseCase,
    private readonly cookie: SessionCookie,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>();
    const token = this.cookie.read(request);
    if (!token) throw new UnauthorizedException(AUTH_MESSAGES.sessionRequired);

    const valid = await this.validateSession.execute(token);
    if (!valid) throw new UnauthorizedException(AUTH_MESSAGES.sessionExpired);

    request.user = {
      id: valid.user.id,
      email: valid.user.email,
      name: valid.user.name,
      roles: valid.user.roles,
      sessionId: valid.session.id,
      sessionExpiresAt: valid.expiresAt,
    };
    return true;
  }
}
