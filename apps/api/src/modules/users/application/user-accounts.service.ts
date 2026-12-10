import { Inject, Injectable } from '@nestjs/common';
import type { RoleName } from '@atlas/shared';
import {
  USER_ACCOUNT_REPOSITORY,
  type UserAccount,
  type UserAccountRepository,
} from '../domain/user-account.js';

/**
 * Servicio público del módulo users para otros módulos (hoy: auth).
 * Es la única vía para leer cuentas sin consultar directamente las tablas `users` y `user_roles`.
 */
@Injectable()
export class UserAccountsService {
  constructor(
    @Inject(USER_ACCOUNT_REPOSITORY) private readonly repository: UserAccountRepository,
  ) {}

  findByEmail(email: string): Promise<UserAccount | null> {
    return this.repository.findByEmail(email.trim().toLowerCase());
  }

  findById(id: string): Promise<UserAccount | null> {
    return this.repository.findById(id);
  }

  recordLogin(id: string, at: Date = new Date()): Promise<void> {
    return this.repository.recordLogin(id, at);
  }

  /** Usuarios activos con el rol (p. ej. los administradores a quienes avisar, HU-CRU-40). */
  findActiveIdsByRole(role: RoleName): Promise<string[]> {
    return this.repository.findActiveIdsByRole(role);
  }

  /** Recibe el hash ya calculado: este módulo nunca ve la contraseña en claro. */
  changePassword(id: string, passwordHash: string): Promise<void> {
    return this.repository.changePassword(id, passwordHash);
  }
}
