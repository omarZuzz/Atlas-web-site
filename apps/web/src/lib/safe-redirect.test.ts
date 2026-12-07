import { describe, expect, it } from 'vitest';
import { safeAdminRedirect } from './safe-redirect';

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
    ['javascript:alert(1)'],
  ])('vuelve al Dashboard con %s', (next) => {
    expect(safeAdminRedirect(next)).toBe('/admin');
  });
});
