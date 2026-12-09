import { describe, expect, it } from 'vitest';
import { changePasswordUrl, safeAdminRedirect } from './safe-redirect';

describe('safeAdminRedirect', () => {
  it('acepta rutas internas del panel', () => {
    expect(safeAdminRedirect('/admin')).toBe('/admin');
    expect(safeAdminRedirect('/admin/paquetes?pagina=2')).toBe('/admin/paquetes?pagina=2');
  });

  it.each([
    [undefined],
    [''],
    ['https://malicioso.com/admin'],
    ['//malicioso.com/admin'],
    ['/\\malicioso.com'],
    ['/paquetes/punta-cana'],
    ['/administrador'],
    ['/admin/login'],
    ['/admin/cambiar-contrasena'],
    ['javascript:alert(1)'],
  ])('vuelve al Dashboard con %s', (next) => {
    expect(safeAdminRedirect(next)).toBe('/admin');
  });
});

describe('changePasswordUrl', () => {
  it('recuerda la URL pedida solo si es interna del panel (HU-PWD-02)', () => {
    expect(changePasswordUrl('/admin')).toBe('/admin/cambiar-contrasena');
    expect(changePasswordUrl('/admin/reservas?id=7')).toBe(
      '/admin/cambiar-contrasena?next=%2Fadmin%2Freservas%3Fid%3D7',
    );
    expect(changePasswordUrl('https://malicioso.com')).toBe('/admin/cambiar-contrasena');
  });
});
