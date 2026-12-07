import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.schema.js';
import { OriginGuard } from './origin.guard.js';

const config = {
  get: () => ['http://localhost:3000'],
} as unknown as ConfigService<Env, true>;

const contextWith = (method: string, headers: Record<string, string>): ExecutionContext =>
  ({
    switchToHttp: () => ({
      getRequest: () => ({
        method,
        protocol: 'https',
        get: (name: string) => (name === 'host' ? 'atlastravel.cl' : headers[name]),
      }),
    }),
  }) as unknown as ExecutionContext;

describe('OriginGuard', () => {
  const guard = new OriginGuard(config);

  it('deja pasar los métodos de solo lectura', () => {
    expect(guard.canActivate(contextWith('GET', { origin: 'https://malicioso.com' }))).toBe(true);
  });

  it('acepta el mismo origen y los orígenes configurados', () => {
    expect(guard.canActivate(contextWith('POST', { origin: 'https://atlastravel.cl' }))).toBe(true);
    expect(guard.canActivate(contextWith('POST', { origin: 'http://localhost:3000' }))).toBe(true);
    expect(
      guard.canActivate(contextWith('POST', { referer: 'https://atlastravel.cl/admin/login' })),
    ).toBe(true);
  });

  it('rechaza un origen ajeno', () => {
    expect(() =>
      guard.canActivate(contextWith('POST', { origin: 'https://malicioso.com' })),
    ).toThrow(ForbiddenException);
  });

  it('deja pasar clientes sin navegador (sin Origin ni Referer)', () => {
    expect(guard.canActivate(contextWith('POST', {}))).toBe(true);
  });
});
