import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionKey, RoleName } from '@atlas/shared';
import { InMemoryRolePermissions } from '../../../../test/fakes/roles-fakes.js';
import { RolePermissionsService } from '../application/role-permissions.service.js';
import { PermissionsGuard } from './permissions.guard.js';

const contextWith = (roles: RoleName[] | undefined): ExecutionContext =>
  ({
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({
      getRequest: () => ({
        user: roles ? { id: '1', email: 'a@b.cl', name: 'A', roles } : undefined,
      }),
    }),
  }) as unknown as ExecutionContext;

describe('PermissionsGuard (HU-CRU-51)', () => {
  const reflector = new Reflector();
  let repository: InMemoryRolePermissions;
  let guard: PermissionsGuard;

  beforeEach(() => {
    repository = new InMemoryRolePermissions();
    guard = new PermissionsGuard(reflector, new RolePermissionsService(repository));
  });

  const requires = (...keys: PermissionKey[]) =>
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(keys);

  it('deja pasar los endpoints sin @RequirePermission y no consulta la base', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    await expect(guard.canActivate(contextWith([RoleName.VENDEDOR]))).resolves.toBe(true);
    expect(repository.reads).toBe(0);
  });

  it('permite si el rol tiene al menos uno de los permisos exigidos', async () => {
    requires(PermissionKey.CATALOGS_MANAGE, PermissionKey.PACKAGES_EDIT);
    await expect(guard.canActivate(contextWith([RoleName.AGENTE]))).resolves.toBe(true);
  });

  it('responde 403 si el rol no tiene el permiso (criterio 1)', async () => {
    requires(PermissionKey.CATALOGS_MANAGE);
    await expect(guard.canActivate(contextWith([RoleName.AGENTE]))).rejects.toThrow(
      ForbiddenException,
    );
    await expect(guard.canActivate(contextWith([RoleName.VENDEDOR]))).rejects.toThrow(
      ForbiddenException,
    );
    await expect(guard.canActivate(contextWith(undefined))).rejects.toThrow(ForbiddenException);
  });

  it('lee los permisos en cada petición: un cambio aplica sin cerrar sesión (criterio 3)', async () => {
    requires(PermissionKey.PACKAGES_VIEW);
    await expect(guard.canActivate(contextWith([RoleName.AGENTE]))).resolves.toBe(true);

    repository.assignments.get(RoleName.AGENTE)?.delete(PermissionKey.PACKAGES_VIEW);
    await expect(guard.canActivate(contextWith([RoleName.AGENTE]))).rejects.toThrow(
      ForbiddenException,
    );
    expect(repository.reads).toBe(2);
  });
});
