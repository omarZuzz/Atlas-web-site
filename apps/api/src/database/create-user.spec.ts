import { RoleName } from '@atlas/shared';
import { parseArgs, validateEmail, validatePassword, validateRole } from './create-user.js';

describe('create-user', () => {
  it('lee las opciones de la línea de comandos', () => {
    expect(parseArgs(['--email', 'Ana@Atlas.cl', '--name', 'Ana', '--role', 'agente'])).toEqual({
      email: 'Ana@Atlas.cl',
      name: 'Ana',
      role: 'agente',
      resetPassword: false,
      forceChange: true,
    });
    expect(parseArgs(['--reset-password', '--no-force-change'])).toEqual({
      resetPassword: true,
      forceChange: false,
    });
    expect(parseArgs(['--help'])).toBe('help');
  });

  it('rechaza opciones desconocidas o sin valor', () => {
    expect(() => parseArgs(['--password', 'x'])).toThrow('Opción desconocida');
    expect(() => parseArgs(['--email'])).toThrow('Falta el valor');
  });

  it('normaliza el correo y valida el rol', () => {
    expect(validateEmail('  Ana@Atlas.CL ')).toBe('ana@atlas.cl');
    expect(() => validateEmail('ana@')).toThrow('Correo inválido');
    expect(validateRole('vendedor')).toBe(RoleName.VENDEDOR);
    expect(() => validateRole('ROOT')).toThrow('Rol inválido');
  });

  it('aplica la política de contraseñas del panel (HU-PWD-04)', () => {
    const email = 'ana@atlas.cl';
    expect(() => validatePassword('corta1', email)).toThrow('10 caracteres');
    expect(() => validatePassword('una-clave-larga', email)).toThrow('un número');
    expect(() => validatePassword('charlie123', email)).toThrow('muy común');
    expect(() => validatePassword('una-clave-larga-2026', email)).not.toThrow();
  });
});
