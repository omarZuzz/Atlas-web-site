import type { Request } from 'express';
import type { AuthenticatedUser } from '../types/authenticated-user.js';
import { requestContext, type ActorContext } from './request-context.js';

/** Usuario de la sesión más IP y navegador, para los casos de uso que auditan. */
export const actorFrom = (user: AuthenticatedUser, request: Request): ActorContext => ({
  actorId: user.id,
  ...requestContext(request),
});
