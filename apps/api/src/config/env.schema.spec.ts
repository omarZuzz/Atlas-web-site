import { durationToSeconds } from './env.schema.js';
import { validateEnv } from './env.validation.js';

const validEnv = {
  NODE_ENV: 'test',
  DATABASE_URL: 'mysql://user:pass@localhost:3306/atlas',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
  TWO_FACTOR_ENCRYPTION_KEY: 'f'.repeat(64),
  WEB_REVALIDATE_URL: 'http://localhost:3000/_internal/revalidate',
  REVALIDATE_SECRET: 'c'.repeat(32),
  CORS_ORIGINS: 'http://localhost:3000, https://atlastravel.cl',
};

describe('validateEnv', () => {
  it('aplica valores por defecto y transforma los campos', () => {
    const env = validateEnv(validEnv);
    expect(env.API_PREFIX).toBe('api/v1');
    expect(env.PORT).toBe(3001);
    expect(env.JWT_ACCESS_TTL).toBe(900);
    expect(env.CORS_ORIGINS).toEqual(['http://localhost:3000', 'https://atlastravel.cl']);
  });

  it('normaliza las barras del prefijo', () => {
    expect(validateEnv({ ...validEnv, API_PREFIX: '/v1/' }).API_PREFIX).toBe('v1');
  });

  it('falla si falta una variable obligatoria, sin exponer valores', () => {
    const { JWT_ACCESS_SECRET: _omitted, ...rest } = validEnv;
    expect(() => validateEnv(rest)).toThrow(/JWT_ACCESS_SECRET/);
    expect(() => validateEnv({ ...validEnv, JWT_REFRESH_SECRET: 'corto' })).not.toThrow(/corto/);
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
