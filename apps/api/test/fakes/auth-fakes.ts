import { RoleName, UserStatus } from '@atlas/shared';
import type { AuditEntry } from '../../src/modules/audit/domain/audit-entry.js';
import type { AuthPolicy } from '../../src/modules/auth/domain/auth-policy.js';
import type {
  LoginAttempt,
  LoginAttemptRepository,
} from '../../src/modules/auth/domain/login-attempt.js';
import type { Session, SessionRepository } from '../../src/modules/auth/domain/session.js';
import type { UserAccount } from '../../src/modules/users/domain/user-account.js';
import type { PasswordHasher } from '../../src/shared/security/password-hasher.js';

/** Dobles en memoria para probar auth sin base de datos. */

export const testPolicy: AuthPolicy = {
  idleTtlAdmin: 1800,
  idleTtl: 3600,
  absoluteTtl: 43200,
  rememberTtl: 2592000,
  maxFailedAttempts: 5,
  lockWindow: 900,
  lockDuration: 900,
};

/** Hash "falso": `hash:<clave>`. Suficiente para probar la lógica sin argon2. */
export const fakeHasher: PasswordHasher = {
  hash: (plain) => Promise.resolve(`hash:${plain}`),
  verify: (hash, plain) => Promise.resolve(hash === `hash:${plain}`),
};

export const buildUser = (overrides: Partial<UserAccount> = {}): UserAccount => ({
  id: 'user-1',
  email: 'ana@atlastravel.cl',
  name: 'Ana',
  status: UserStatus.ACTIVE,
  passwordHash: 'hash:clave-segura-123',
  mustChangePassword: false,
  twoFactorEnabled: false,
  roles: [RoleName.AGENTE],
  ...overrides,
});

export class FakeUsers {
  readonly logins: string[] = [];
  constructor(readonly users: UserAccount[]) {}

  findByEmail(email: string): Promise<UserAccount | null> {
    const normalized = email.trim().toLowerCase();
    return Promise.resolve(this.users.find((user) => user.email === normalized) ?? null);
  }

  findById(id: string): Promise<UserAccount | null> {
    return Promise.resolve(this.users.find((user) => user.id === id) ?? null);
  }

  recordLogin(id: string): Promise<void> {
    this.logins.push(id);
    return Promise.resolve();
  }

  findActiveIdsByRole(role: RoleName): Promise<string[]> {
    return Promise.resolve(
      this.users
        .filter((user) => user.status === UserStatus.ACTIVE && user.roles.includes(role))
        .map((user) => user.id),
    );
  }
  namesByIds(ids: readonly string[]): Promise<Map<string, string>> {
    return Promise.resolve(
      new Map(
        this.users.filter((user) => ids.includes(user.id)).map((user) => [user.id, user.name]),
      ),
    );
  }

  changePassword(id: string, passwordHash: string): Promise<void> {
    const user = this.users.find((candidate) => candidate.id === id);
    if (user) Object.assign(user, { passwordHash, mustChangePassword: false });
    return Promise.resolve();
  }
}

export class FakeAudit {
  readonly entries: AuditEntry[] = [];
  record(entry: AuditEntry): Promise<void> {
    this.entries.push(entry);
    return Promise.resolve();
  }
  actions(): string[] {
    return this.entries.map((entry) => entry.action);
  }
}

export class InMemorySessions implements SessionRepository {
  readonly sessions = new Map<string, Session>();

  create(session: Session): Promise<void> {
    this.sessions.set(session.id, { ...session });
    return Promise.resolve();
  }
  findById(id: string): Promise<Session | null> {
    const session = this.sessions.get(id);
    return Promise.resolve(session ? { ...session } : null);
  }
  touch(id: string, at: Date): Promise<void> {
    const session = this.sessions.get(id);
    if (session) session.lastSeenAt = at;
    return Promise.resolve();
  }
  revoke(id: string, at: Date): Promise<void> {
    const session = this.sessions.get(id);
    if (session && !session.revokedAt) session.revokedAt = at;
    return Promise.resolve();
  }
  revokeOthers(userId: string, keepId: string, at: Date): Promise<void> {
    for (const session of this.sessions.values()) {
      if (session.userId === userId && session.id !== keepId && !session.revokedAt) {
        session.revokedAt = at;
      }
    }
    return Promise.resolve();
  }
}

export class InMemoryLoginAttempts implements LoginAttemptRepository {
  readonly attempts: (LoginAttempt & { createdAt: Date })[] = [];
  /** Reloj de los intentos: se ajusta desde la prueba. */
  now = new Date();

  record(attempt: LoginAttempt): Promise<void> {
    this.attempts.push({ ...attempt, createdAt: this.now });
    return Promise.resolve();
  }

  findRecentFailures(email: string, since: Date): Promise<Date[]> {
    const ofEmail = this.attempts.filter((attempt) => attempt.email === email);
    const lastSuccess = ofEmail
      .filter((attempt) => attempt.success && attempt.createdAt >= since)
      .at(-1)?.createdAt;
    return Promise.resolve(
      ofEmail
        .filter(
          (attempt) =>
            !attempt.success &&
            attempt.reason === 'invalid_credentials' &&
            (lastSuccess ? attempt.createdAt > lastSuccess : attempt.createdAt >= since),
        )
        .map((attempt) => attempt.createdAt),
    );
  }
}
