import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PERMISSION_KEYS, PermissionKey } from '@atlas/shared';
import { FakeAudit } from '../../../../test/fakes/auth-fakes.js';
import type { AuditService } from '../../audit/application/audit.service.js';
import { PackageStatus, type StatusActor } from '../domain/package-status.js';
import type {
  PackageStatusRepository,
  PackageStatusSnapshot,
  PackageStatusTransition,
} from '../domain/package-status.repository.js';
import type { WebRevalidator } from '../../../shared/web-revalidation/web-revalidator.js';
import { TransitionPackageStatusUseCase } from './transition-package-status.use-case.js';

const NOW = new Date('2026-12-09T15:00:00.000Z');
const DEADLINE = new Date('2026-12-20T02:59:00.000Z'); // 19-12-2026 23:59 en Santiago

class InMemoryPackageStatus implements PackageStatusRepository {
  readonly transitions: PackageStatusTransition[] = [];
  /** Simula que otra persona cambió el estado entre la lectura y la escritura. */
  concurrentChange = false;
  constructor(readonly packages: Map<string, PackageStatusSnapshot>) {}

  findForTransition(id: string): Promise<PackageStatusSnapshot | null> {
    const found = this.packages.get(id);
    return Promise.resolve(found ? { ...found } : null);
  }

  applyTransition(transition: PackageStatusTransition): Promise<boolean> {
    const current = this.packages.get(transition.packageId);
    if (!current || current.status !== transition.from || this.concurrentChange) {
      return Promise.resolve(false);
    }
    current.status = transition.to;
    this.transitions.push(transition);
    return Promise.resolve(true);
  }
}

const admin: StatusActor = { type: 'USER', userId: 'admin-1', permissions: PERMISSION_KEYS };
const agent: StatusActor = {
  type: 'USER',
  userId: 'agente-1',
  permissions: [
    PermissionKey.PACKAGES_VIEW,
    PermissionKey.PACKAGES_CREATE,
    PermissionKey.PACKAGES_EDIT,
  ],
};

describe('TransitionPackageStatusUseCase (D-17, D-22)', () => {
  let repository: InMemoryPackageStatus;
  let audit: FakeAudit;
  let revalidated: string[];
  let useCase: TransitionPackageStatusUseCase;

  const pkg = (status: PackageStatus, saleDeadlineAt: Date | null = DEADLINE) => {
    repository.packages.set('pkg-1', {
      id: 'pkg-1',
      slug: 'msc-meraviglia-caribe-y-bahamas',
      status,
      saleDeadlineAt,
    });
  };

  beforeEach(() => {
    repository = new InMemoryPackageStatus(new Map());
    audit = new FakeAudit();
    revalidated = [];
    const revalidator: WebRevalidator = {
      revalidatePackage: (slug) => Promise.resolve(void revalidated.push(slug)),
      revalidateExchangeRate: () => Promise.resolve(),
    };
    useCase = new TransitionPackageStatusUseCase(
      repository,
      revalidator,
      audit as unknown as AuditService,
    );
  });

  it('publica un paquete Inactivo: guarda el historial, audita y revalida la ficha', async () => {
    pkg(PackageStatus.DRAFT);
    const result = await useCase.execute(
      { packageId: 'pkg-1', to: PackageStatus.PUBLISHED, actor: admin, ip: '127.0.0.1' },
      NOW,
    );

    expect(result).toEqual({ packageId: 'pkg-1', from: 'DRAFT', to: 'PUBLISHED' });
    expect(repository.transitions[0]).toMatchObject({
      from: 'DRAFT',
      to: 'PUBLISHED',
      triggeredBy: 'USER',
      userId: 'admin-1',
      at: NOW,
      fields: { publishedAt: NOW, expiredAt: null, expiredReason: null, updatedById: 'admin-1' },
    });
    expect(audit.entries).toEqual([
      expect.objectContaining({
        action: 'package.status.update',
        entity: 'packages',
        entityId: 'pkg-1',
        before: { status: 'DRAFT' },
        after: { status: 'PUBLISHED', reason: null, triggeredBy: 'USER' },
      }),
    ]);
    expect(revalidated).toEqual(['msc-meraviglia-caribe-y-bahamas']);
  });

  it('rechaza Inactivo → Vencido: no es una transición permitida', async () => {
    pkg(PackageStatus.DRAFT);
    await expect(
      useCase.execute({ packageId: 'pkg-1', to: PackageStatus.EXPIRED, actor: admin }, NOW),
    ).rejects.toThrow('No se puede pasar un paquete de «Inactivo» a «Vencido».');
    expect(repository.transitions).toHaveLength(0);
    expect(audit.entries).toHaveLength(0);
  });

  it('no usa los estados de aprobación (D-17)', async () => {
    pkg(PackageStatus.DRAFT);
    await expect(
      useCase.execute({ packageId: 'pkg-1', to: PackageStatus.PENDING_REVIEW, actor: admin }, NOW),
    ).rejects.toThrow(UnprocessableEntityException);
  });

  it('solo el Sistema vence un paquete, con motivo y sin usuario (HU-CRU-31)', async () => {
    pkg(PackageStatus.PUBLISHED);
    await expect(
      useCase.execute({ packageId: 'pkg-1', to: PackageStatus.EXPIRED, actor: admin }, NOW),
    ).rejects.toThrow('Este cambio de estado lo hace solo el sistema.');

    await useCase.execute(
      { packageId: 'pkg-1', to: PackageStatus.EXPIRED, actor: { type: 'SYSTEM' } },
      NOW,
    );
    expect(repository.transitions[0]).toMatchObject({
      triggeredBy: 'SYSTEM',
      userId: null,
      reason: 'Fecha límite cumplida',
      fields: { expiredAt: NOW, expiredReason: 'DEADLINE_REACHED' },
    });
    expect(audit.entries[0]?.userId).toBeNull();
    expect(revalidated).toHaveLength(1);
  });

  it('responde 403 si la persona no tiene el permiso de la transición', async () => {
    pkg(PackageStatus.DRAFT);
    await expect(
      useCase.execute({ packageId: 'pkg-1', to: PackageStatus.PUBLISHED, actor: agent }, NOW),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      useCase.execute({ packageId: 'pkg-1', to: PackageStatus.TRASHED, actor: agent }, NOW),
    ).rejects.toThrow(ForbiddenException);
  });

  it('para publicar exige una fecha límite futura (HU-CRU-30)', async () => {
    pkg(PackageStatus.DRAFT, null);
    await expect(
      useCase.execute({ packageId: 'pkg-1', to: PackageStatus.PUBLISHED, actor: admin }, NOW),
    ).rejects.toThrow('Falta la fecha límite de venta: es obligatoria para publicar.');

    pkg(PackageStatus.EXPIRED, new Date('2026-12-01T00:00:00.000Z'));
    await expect(
      useCase.execute({ packageId: 'pkg-1', to: PackageStatus.PUBLISHED, actor: admin }, NOW),
    ).rejects.toThrow('La fecha límite de venta ya pasó: indica una fecha futura para publicar.');
  });

  it('desactivar un publicado pide motivo y vuelve a Inactivo (HU-CRU-27)', async () => {
    pkg(PackageStatus.PUBLISHED);
    await expect(
      useCase.execute(
        { packageId: 'pkg-1', to: PackageStatus.DRAFT, actor: admin, reason: '   ' },
        NOW,
      ),
    ).rejects.toThrow('Indica el motivo del cambio.');

    await useCase.execute(
      { packageId: 'pkg-1', to: PackageStatus.DRAFT, actor: admin, reason: 'Sin cupos' },
      NOW,
    );
    expect(repository.transitions[0]).toMatchObject({ to: 'DRAFT', reason: 'Sin cupos' });
    expect(revalidated).toHaveLength(1);
  });

  it('la papelera guarda trashedAt y restaurar vuelve a Inactivo sin él (D-18)', async () => {
    pkg(PackageStatus.DRAFT);
    await useCase.execute({ packageId: 'pkg-1', to: PackageStatus.TRASHED, actor: admin }, NOW);
    await useCase.execute({ packageId: 'pkg-1', to: PackageStatus.DRAFT, actor: admin }, NOW);

    expect(repository.transitions.map((t) => [t.from, t.to, t.fields.trashedAt])).toEqual([
      ['DRAFT', 'TRASHED', NOW],
      ['TRASHED', 'DRAFT', null],
    ]);
    expect(revalidated).toHaveLength(0); // nunca estuvo en el sitio
  });

  it('404 si no existe, 422 si ya está en ese estado y 409 si cambió en paralelo', async () => {
    await expect(
      useCase.execute({ packageId: 'nada', to: PackageStatus.PUBLISHED, actor: admin }, NOW),
    ).rejects.toThrow(NotFoundException);

    pkg(PackageStatus.PUBLISHED);
    await expect(
      useCase.execute({ packageId: 'pkg-1', to: PackageStatus.PUBLISHED, actor: admin }, NOW),
    ).rejects.toThrow('El paquete ya está en estado «Publicado».');

    repository.concurrentChange = true;
    await expect(
      useCase.execute({ packageId: 'pkg-1', to: PackageStatus.TRASHED, actor: admin }, NOW),
    ).rejects.toThrow(ConflictException);
    expect(audit.entries).toHaveLength(0);
  });
});
