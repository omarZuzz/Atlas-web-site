import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.schema.js';
import { CronTokenGuard } from './cron-token.guard.js';

const TOKEN = 'k'.repeat(32);
const guard = new CronTokenGuard({
  get: () => TOKEN,
} as unknown as ConfigService<Env, true>);

const contextWith = (header?: string): ExecutionContext =>
  ({
    switchToHttp: () => ({
      getRequest: () => ({ get: (name: string) => (name === 'x-cron-token' ? header : undefined) }),
    }),
  }) as unknown as ExecutionContext;

describe('CronTokenGuard (D-13)', () => {
  it('deja pasar con el token correcto', () => {
    expect(guard.canActivate(contextWith(TOKEN))).toBe(true);
  });

  it.each([[undefined], [''], ['k'.repeat(31)], ['otro-token-cualquiera']])(
    'responde 401 con %p',
    (header) => {
      expect(() => guard.canActivate(contextWith(header))).toThrow(UnauthorizedException);
    },
  );
});
