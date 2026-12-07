import { RoleName } from '@atlas/shared';
import { parseArgs, validateEmail, validatePassword, validateRole } from './create-user.js';

describe('create-user', () => {
  it('lee las opciones de la línea de comandos', () => {
    expect(parseArgs(['--email', 'Ana@Atlas.cl', '--name', 'Ana', '--role', 'agente'])).toEqual({
      email: 'Ana@Atlas.cl',
      name: 'Ana',
      role: 'agente',
      resetPassword: false,
    });
    expect(parseArgs(['--reset-password'])).toEqual({ resetPassword: true });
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

  it('exige contraseñas de al menos 12 caracteres', () => {
    expect(() => validatePassword('corta')).toThrow('12 caracteres');
    expect(() => validatePassword('una-clave-larga')).not.toThrow();
  });
});
