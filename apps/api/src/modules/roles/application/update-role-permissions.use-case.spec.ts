import { NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { PERMISSION_KEYS, PermissionKey, RoleName } from '@atlas/shared';
import { FakeAudit } from '../../../../test/fakes/auth-fakes.js';
import { InMemoryRolePermissions } from '../../../../test/fakes/roles-fakes.js';
import type { AuditService } from '../../audit/application/audit.service.js';
import { ListRolePermissionsUseCase } from './list-role-permissions.use-case.js';
import { RolePermissionsService } from './role-permissions.service.js';
import { UpdateRolePermissionsUseCase } from './update-role-permissions.use-case.js';

const context = { actorId: 'admin-1', ip: '127.0.0.1', userAgent: 'jest' };

describe('UpdateRolePermissionsUseCase (HU-CRU-51)', () => {
  let repository: InMemoryRolePermissions;
  let audit: FakeAudit;
  let useCase: UpdateRolePermissionsUseCase;

  beforeEach(() => {
    repository = new InMemoryRolePermissions();
    audit = new FakeAudit();
    useCase = new UpdateRolePermissionsUseCase(
      repository,
      audit as unknown as AuditService,
      new ListRolePermissionsUseCase(repository),
    );
  });

  it('reemplaza los permisos del rol, los audita y devuelve la matriz (criterios 3 y 4)', async () => {
    const matrix = await useCase.execute({
      ...context,
      role: RoleName.AGENTE,
      permissions: [PermissionKey.PACKAGES_VIEW, PermissionKey.PACKAGES_PUBLISH],
    });

    const agent = matrix.roles.find((role) => role.name === RoleName.AGENTE);
    expect(agent?.permissions).toEqual(['packages.publish', 'packages.view']);
    expect(await new RolePermissionsService(repository).permissionsOf([RoleName.AGENTE])).toEqual([
      'packages.publish',
      'packages.view',
    ]);
    expect(audit.entries).toEqual([
      expect.objectContaining({
        userId: 'admin-1',
        action: 'role.permissions.update',
        entity: 'role',
        entityId: 'AGENTE',
        before: {
          permissions: [
            'bookings.manage',
            'bookings.view',
            'packages.create',
            'packages.edit',
            'packages.view',
          ],
        },
        after: { permissions: ['packages.publish', 'packages.view'] },
      }),
    ]);
  });

  it('no audita si no hubo cambios', async () => {
    await useCase.execute({
      ...context,
      role: RoleName.AGENTE,
      permissions: [
        PermissionKey.PACKAGES_EDIT,
        PermissionKey.PACKAGES_VIEW,
        PermissionKey.PACKAGES_CREATE,
        PermissionKey.BOOKINGS_VIEW,
        PermissionKey.BOOKINGS_MANAGE,
      ],
    });
    expect(audit.entries).toHaveLength(0);
  });

  it('no permite modificar al Administrador (D-21)', async () => {
    await expect(
      useCase.execute({ ...context, role: RoleName.ADMIN, permissions: [] }),
    ).rejects.toThrow(UnprocessableEntityException);
    expect(
      await new RolePermissionsService(repository).permissionsOf([RoleName.ADMIN]),
    ).toHaveLength(PERMISSION_KEYS.length);
  });

  it('responde 404 si el rol no existe en la base', async () => {
    repository.assignments.delete(RoleName.VENDEDOR);
    await expect(
      useCase.execute({ ...context, role: RoleName.VENDEDOR, permissions: [] }),
    ).rejects.toThrow(NotFoundException);
  });

  it('conserva las claves antiguas que no administra el módulo', async () => {
    repository.assignments.get(RoleName.AGENTE)?.add('packages.submit');
    await useCase.execute({ ...context, role: RoleName.AGENTE, permissions: [] });
    expect([...(repository.assignments.get(RoleName.AGENTE) ?? [])]).toEqual(['packages.submit']);
  });
});
