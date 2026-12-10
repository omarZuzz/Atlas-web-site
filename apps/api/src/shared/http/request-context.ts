import type { Request } from 'express';

/** Datos de la petición que se guardan en la auditoría. */
export interface RequestContext {
  ip: string | null;
  userAgent: string | null;
}

export const requestContext = (request: Request): RequestContext => ({
  ip: request.ip ?? null,
  userAgent: request.get('user-agent') ?? null,
});

/** Quién hace la acción y desde dónde (para la auditoría). */
export interface ActorContext extends RequestContext {
  actorId: string;
}
