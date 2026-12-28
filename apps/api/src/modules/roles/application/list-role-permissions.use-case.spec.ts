import { PERMISSION_KEYS, RoleName } from '@atlas/shared';
import { InMemoryRolePermissions } from '../../../../test/fakes/roles-fakes.js';
import { ListRolePermissionsUseCase } from './list-role-permissions.use-case.js';
import { RolePermissionsService } from './role-permissions.service.js';

describe('ListRolePermissionsUseCase y RolePermissionsService (HU-CRU-51)', () => {
  it('arma la matriz con las 11 claves, los roles en orden y el Administrador bloqueado', async () => {
    const repository = new InMemoryRolePermissions();
    repository.assignments.get(RoleName.AGENTE)?.add('packages.approve'); // clave antigua (D-19)

    const matrix = await new ListRolePermissionsUseCase(repository).execute();

    expect(matrix.permissions.map((permission) => permission.key)).toEqual(PERMISSION_KEYS);
    expect(matrix.roles.map((role) => [role.name, role.locked])).toEqual([
      ['ADMIN', true],
      ['AGENTE', false],
      ['VENDEDOR', false],
    ]);
    expect(matrix.roles[1]?.permissions).toEqual([
      'bookings.manage',
      'bookings.view',
      'packages.create',
      'packages.edit',
      'packages.view',
    ]);
    // D-93: el vendedor parte solo con las pre-reservas.
    expect(matrix.roles[2]?.permissions).toEqual(['bookings.manage', 'bookings.view']);
  });

  it('entrega los permisos de varios roles sin repetir ni claves antiguas', async () => {
    const repository = new InMemoryRolePermissions();
    repository.assignments.get(RoleName.AGENTE)?.add('packages.submit');
    const service = new RolePermissionsService(repository);

    expect(await service.permissionsOf([RoleName.AGENTE, RoleName.VENDEDOR])).toEqual([
      'bookings.manage',
      'bookings.view',
      'packages.create',
      'packages.edit',
      'packages.view',
    ]);
    expect(await service.permissionsOf([])).toEqual([]);
    expect(repository.reads).toBe(1);
  });
});
