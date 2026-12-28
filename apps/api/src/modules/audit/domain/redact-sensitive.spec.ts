import { REDACTED, redactSensitive } from './redact-sensitive.js';

describe('redactSensitive (D-09)', () => {
  it('oculta contraseñas, tokens, cookies y secretos a cualquier profundidad', () => {
    const at = new Date('2027-01-10T12:00:00.000Z');
    expect(
      redactSensitive({
        email: 'ana@atlastravel.cl',
        password: 'clave-segura-123',
        nested: { sessionToken: 'abc', cookie: 'atlas_admin_sid=1', ok: 1 },
        list: [{ twoFactorSecret: 'x', label: 'Interior' }],
        at,
        empty: null,
      }),
    ).toEqual({
      email: 'ana@atlastravel.cl',
      password: REDACTED,
      nested: { sessionToken: REDACTED, cookie: REDACTED, ok: 1 },
      list: [{ twoFactorSecret: REDACTED, label: 'Interior' }],
      at,
      empty: null,
    });
  });

  it('no inventa valores: una clave sensible vacía queda vacía', () => {
    expect(redactSensitive({ token: null, password: undefined })).toEqual({
      token: null,
      password: undefined,
    });
  });
});
