import type { RoleName, UserStatus } from '@atlas/shared';

/** Cuenta de un usuario interno del panel, con lo necesario para autenticarlo. */
export interface UserAccount {
  id: string;
  email: string;
  name: string;
  status: UserStatus;
  /** Hash argon2id. Nunca sale de la API. */
  passwordHash: string;
  mustChangePassword: boolean;
  twoFactorEnabled: boolean;
  roles: RoleName[];
}

export interface UserAccountRepository {
  /** Busca por email ya normalizado (minúsculas, sin espacios). */
  findByEmail(email: string): Promise<UserAccount | null>;
  findById(id: string): Promise<UserAccount | null>;
  recordLogin(id: string, at: Date): Promise<void>;
  /** Guarda el nuevo hash y quita la marca «debe cambiar contraseña» (HU-PWD-02). */
  changePassword(id: string, passwordHash: string): Promise<void>;
  /** Ids de los usuarios activos que tienen el rol. */
  findActiveIdsByRole(role: RoleName): Promise<string[]>;
  /** Nombre visible de cada cuenta (listados del panel). */
  namesByIds(ids: readonly string[]): Promise<Map<string, string>>;
}

export const USER_ACCOUNT_REPOSITORY = Symbol('USER_ACCOUNT_REPOSITORY');
