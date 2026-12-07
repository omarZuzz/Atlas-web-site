import { describe, expect, it } from 'vitest';
import { loginCopy } from '@/data/admin-auth-copy';
import { ApiClientError } from '@/lib/api-client';
import { loginErrorMessage, validateLogin } from './login-form';

describe('validateLogin', () => {
  it('pide email y contraseña y revisa el formato del email', () => {
    expect(validateLogin('', '')).toEqual({
      email: loginCopy.errors.emailRequired,
      password: loginCopy.errors.passwordRequired,
    });
    expect(validateLogin('ana@', 'x').email).toBe(loginCopy.errors.emailInvalid);
    expect(validateLogin('  ana@atlastravel.cl ', 'x')).toEqual({});
  });
});

describe('loginErrorMessage', () => {
  const apiError = (status: number) => new ApiClientError(status, null, 'error');

  it('usa el mensaje genérico para credenciales inválidas (HU-AUT-01 · criterio 2)', () => {
    expect(loginErrorMessage(apiError(401))).toBe('Email o contraseña incorrectos.');
  });

  it('informa el bloqueo sin confirmar si la cuenta existe (HU-AUT-04)', () => {
    expect(loginErrorMessage(apiError(429))).toBe(
      'Demasiados intentos. Intenta de nuevo en unos minutos.',
    );
  });

  it('distingue la falta de conexión de otros errores', () => {
    expect(loginErrorMessage(apiError(0))).toBe(loginCopy.errors.network);
    expect(loginErrorMessage(apiError(500))).toBe(loginCopy.errors.generic);
    expect(loginErrorMessage(new Error('x'))).toBe(loginCopy.errors.generic);
  });
});
