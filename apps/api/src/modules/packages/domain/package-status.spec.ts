import { PermissionKey } from '@atlas/shared';
import { findTransition, PACKAGE_STATUS_TRANSITIONS, toVisibleStatus } from './package-status.js';

describe('estados del paquete (D-17, D-22)', () => {
  it('en pantalla solo hay Publicado, Inactivo y Papelera', () => {
    expect(toVisibleStatus('PUBLISHED')).toBe('PUBLISHED');
    expect(toVisibleStatus('DRAFT')).toBe('INACTIVE');
    expect(toVisibleStatus('EXPIRED')).toBe('INACTIVE');
    expect(toVisibleStatus('TRASHED')).toBe('TRASHED');
  });

  it('ninguna transición usa los estados de aprobación ni los permisos eliminados', () => {
    const used = PACKAGE_STATUS_TRANSITIONS.flatMap((rule) => [rule.from, rule.to]);
    expect(used).not.toContain('PENDING_REVIEW');
    expect(used).not.toContain('REJECTED');
    expect(findTransition('DRAFT', 'PUBLISHED')?.permission).toBe(PermissionKey.PACKAGES_PUBLISH);
    expect(findTransition('PUBLISHED', 'EXPIRED')?.permission).toBeNull();
    expect(findTransition('DRAFT', 'EXPIRED')).toBeUndefined();
  });
});
