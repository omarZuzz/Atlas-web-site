import { SetMetadata } from '@nestjs/common';
import type { RoleName } from '@atlas/shared';

export const ROLES_KEY = 'roles';

/** Restringe un endpoint a uno o más roles. Lo evalúa RolesGuard. */
export const Roles = (...roles: RoleName[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);
