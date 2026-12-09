import { describe, expect, it } from 'vitest';
import { checkPasswordRules, passwordStrength } from '@atlas/shared';
import { changePasswordCopy as copy } from '@/data/admin-auth-copy';
import { ApiClientError } from '@/lib/api-client';
import { changePasswordErrorMessage, validateChangePassword } from './change-password-form';

const EMAIL = 'ana@atlastravel.cl';

describe('validateChangePassword (HU-PWD-02 / HU-PWD-04)', () => {
  it('pide la nueva contraseña y su confirmación', () => {
    expect(validateChangePassword('', '', EMAIL)).toEqual({
      newPassword: copy.errors.newRequired,
      confirm: copy.errors.confirmRequired,
    });
  });

  it('exige cumplir los requisitos y que las dos coincidan', () => {
    expect(validateChangePassword('corta1', 'corta1', EMAIL).newPassword).toBe(copy.errors.rules);
    expect(validateChangePassword('Viaje a Cancún 2027', 'otra', EMAIL)).toEqual({
      confirm: copy.errors.mismatch,
    });
    expect(validateChangePassword('Viaje a Cancún 2027', 'Viaje a Cancún 2027', EMAIL)).toEqual({});
  });

  it('avisa si supera el máximo de 128 caracteres', () => {
    const long = `a1${'x'.repeat(127)}`;
    expect(validateChangePassword(long, long, EMAIL).newPassword).toBe(copy.errors.tooLong);
  });
});

describe('política compartida (@atlas/shared)', () => {
  it('evalúa cada regla', () => {
    expect(checkPasswordRules('ANA@atlastravel.cl', { minLength: 10, email: EMAIL })).toEqual({
      minLength: true,
      maxLength: true,
      letter: true,
      number: false,
      notEmail: false,
    });
  });

  it('el indicador de fortaleza sube con el largo y la variedad', () => {
    expect(passwordStrength('')).toBe(0);
    expect(passwordStrength('aaaaaaaa')).toBe(0);
    expect(passwordStrength('clave12345')).toBe(1);
    expect(passwordStrength('Viaje a Cancún 2027')).toBe(4);
  });
});

describe('changePasswordErrorMessage', () => {
  it('muestra los mensajes de la API para errores de validación', () => {
    const error = new ApiClientError(
      400,
      {
        statusCode: 400,
        error: 'Bad Request',
        message: ['Esa contraseña es muy común.'],
        path: '/',
        timestamp: '',
      },
      'error',
    );
    expect(changePasswordErrorMessage(error)).toBe('Esa contraseña es muy común.');
  });

  it('usa mensajes propios para red y errores inesperados', () => {
    expect(changePasswordErrorMessage(new ApiClientError(0, null, 'x'))).toBe(copy.errors.network);
    expect(changePasswordErrorMessage(new ApiClientError(500, null, 'x'))).toBe(
      copy.errors.generic,
    );
  });
});
