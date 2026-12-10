import { PermissionKey } from '@atlas/shared';
import { describe, expect, it } from 'vitest';
import { can } from './permissions';

describe('can (HU-CRU-51)', () => {
  const agent = { permissions: [PermissionKey.PACKAGES_VIEW, PermissionKey.PACKAGES_EDIT] };

  it('es verdadero si la sesión tiene al menos uno de los permisos', () => {
    expect(can(agent, PermissionKey.PACKAGES_EDIT)).toBe(true);
    expect(can(agent, PermissionKey.CATALOGS_MANAGE, PermissionKey.PACKAGES_VIEW)).toBe(true);
  });

  it('es falso sin el permiso o sin sesión', () => {
    expect(can(agent, PermissionKey.PACKAGES_PUBLISH)).toBe(false);
    expect(can(null, PermissionKey.PACKAGES_VIEW)).toBe(false);
    expect(can({ permissions: [] }, PermissionKey.PACKAGES_VIEW)).toBe(false);
  });
});
