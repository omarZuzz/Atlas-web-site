import { durationToSeconds } from './env.schema.js';
import { validateEnv } from './env.validation.js';

const validEnv = {
  NODE_ENV: 'test',
  DATABASE_URL: 'mysql://user:pass@localhost:3306/atlas',
  TWO_FACTOR_ENCRYPTION_KEY: 'f'.repeat(64),
  WEB_REVALIDATE_URL: 'http://localhost:3000/_internal/revalidate',
  REVALIDATE_SECRET: 'c'.repeat(32),
  CRON_TOKEN: 'k'.repeat(32),
  CORS_ORIGINS: 'http://localhost:3000, https://atlastravel.cl',
};

describe('validateEnv', () => {
  it('aplica valores por defecto y transforma los campos', () => {
    const env = validateEnv(validEnv);
    expect(env.API_PREFIX).toBe('api/v1');
    expect(env.PORT).toBe(3001);
    expect(env.SESSION_IDLE_TTL_ADMIN).toBe(1800);
    expect(env.LOGIN_MAX_FAILED_ATTEMPTS).toBe(5);
    expect(env.CORS_ORIGINS).toEqual(['http://localhost:3000', 'https://atlastravel.cl']);
  });

  it('COOKIE_DOMAIN es opcional y se normaliza', () => {
    expect(validateEnv(validEnv).COOKIE_DOMAIN).toBeUndefined();
    expect(validateEnv({ ...validEnv, COOKIE_DOMAIN: '' }).COOKIE_DOMAIN).toBeUndefined();
    expect(validateEnv({ ...validEnv, COOKIE_DOMAIN: ' .atlastravel.cl ' }).COOKIE_DOMAIN).toBe(
      'atlastravel.cl',
    );
  });

  it('normaliza las barras del prefijo', () => {
    expect(validateEnv({ ...validEnv, API_PREFIX: '/v1/' }).API_PREFIX).toBe('v1');
  });

  it('falla si falta una variable obligatoria, sin exponer valores', () => {
    const { REVALIDATE_SECRET: _omitted, ...rest } = validEnv;
    expect(() => validateEnv(rest)).toThrow(/REVALIDATE_SECRET/);
    expect(() => validateEnv({ ...validEnv, REVALIDATE_SECRET: 'corto' })).not.toThrow(/corto/);
  });
});

describe('durationToSeconds', () => {
  it.each([
    ['30s', 30],
    ['15m', 900],
    ['2h', 7200],
    ['7d', 604800],
  ])('%s -> %d', (input, expected) => {
    expect(durationToSeconds(input)).toBe(expected);
  });
});
