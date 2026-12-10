import type { RolePermissionsMatrix } from '@atlas/shared';
import { describe, expect, it } from 'vitest';
import { changedRoles, toDraft, togglePermission } from './role-permissions-state';

const matrix: RolePermissionsMatrix = {
  permissions: [],
  roles: [
    { name: 'ADMIN', description: null, locked: true, permissions: ['packages.view'] },
    {
      name: 'AGENTE',
      description: null,
      locked: false,
      permissions: ['packages.view', 'packages.edit'],
    },
    { name: 'VENDEDOR', description: null, locked: false, permissions: [] },
  ],
};

describe('estado de la matriz de permisos (HU-CRU-51)', () => {
  it('el Administrador no entra al borrador y no se puede alternar (D-21)', () => {
    const draft = toDraft(matrix);
    expect(Object.keys(draft)).toEqual(['AGENTE', 'VENDEDOR']);
    expect(togglePermission(draft, 'ADMIN', 'packages.purge')).toBe(draft);
  });

  it('detecta solo los roles con cambios reales', () => {
    let draft = toDraft(matrix);
    expect(changedRoles(matrix, draft)).toEqual([]);

    draft = togglePermission(draft, 'VENDEDOR', 'packages.view');
    draft = togglePermission(draft, 'AGENTE', 'packages.edit');
    draft = togglePermission(draft, 'AGENTE', 'packages.edit'); // vuelve a como estaba
    expect(changedRoles(matrix, draft)).toEqual([
      { role: 'VENDEDOR', permissions: ['packages.view'] },
    ]);
  });
});
