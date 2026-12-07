import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleName } from '@atlas/shared';
import { RolesGuard } from './roles.guard.js';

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

describe('RolesGuard', () => {
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);

  it('permite el acceso si el endpoint no exige roles', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    expect(guard.canActivate(contextWith([]))).toBe(true);
  });

  it('permite el acceso si el usuario tiene uno de los roles', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([RoleName.ADMIN, RoleName.AGENTE]);
    expect(guard.canActivate(contextWith([RoleName.AGENTE]))).toBe(true);
  });

  it('rechaza si el usuario no tiene el rol o no hay sesión', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([RoleName.ADMIN]);
    expect(() => guard.canActivate(contextWith([RoleName.VENDEDOR]))).toThrow(ForbiddenException);
    expect(() => guard.canActivate(contextWith(undefined))).toThrow(ForbiddenException);
  });
});
