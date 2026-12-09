/** Sesión del panel guardada en base de datos (RNF-02). `id` es el hash SHA-256 del token de la cookie. */
export interface Session {
  id: string;
  userId: string;
  ip: string | null;
  userAgent: string | null;
  remember: boolean;
  /** Segundos de inactividad tolerados. */
  idleTimeout: number;
  lastSeenAt: Date;
  /** Vencimiento absoluto. */
  expiresAt: Date;
  revokedAt: Date | null;
}

/** Momento en que la sesión vence: lo que ocurra primero entre la inactividad y el vencimiento absoluto. */
export const sessionDeadline = (session: Session): Date => {
  const idleDeadline = session.lastSeenAt.getTime() + session.idleTimeout * 1000;
  return new Date(Math.min(idleDeadline, session.expiresAt.getTime()));
};

export const isSessionActive = (session: Session, now: Date): boolean =>
  session.revokedAt === null && sessionDeadline(session).getTime() > now.getTime();

export interface SessionRepository {
  create(session: Session): Promise<void>;
  findById(id: string): Promise<Session | null>;
  touch(id: string, at: Date): Promise<void>;
  revoke(id: string, at: Date): Promise<void>;
  /** Revoca todas las sesiones activas del usuario salvo `keepId` (HU-SEG-02 · criterio 2). */
  revokeOthers(userId: string, keepId: string, at: Date): Promise<void>;
}

export const SESSION_REPOSITORY = Symbol('SESSION_REPOSITORY');
