import { BadRequestException, ConflictException } from '@nestjs/common';
import { FakeAudit } from '../../../../test/fakes/auth-fakes.js';
import {
  FakeUsages,
  InMemoryRegions,
  InMemorySpecialEvents,
} from '../../../../test/fakes/destination-fakes.js';
import type { AuditService } from '../../audit/application/audit.service.js';
import type { DestinationEntity } from '../domain/destination-usage.js';
import { CreateRegionUseCase } from './create-region.use-case.js';
import { CreateSpecialEventUseCase } from './create-special-event.use-case.js';
import { DeleteRegionUseCase } from './delete-region.use-case.js';
import { DeleteSpecialEventUseCase } from './delete-special-event.use-case.js';
import { DestinationUsageRegistry } from './destination-usage.registry.js';
import { GetRegionUseCase } from './get-region.use-case.js';
import { ListRegionOptionsUseCase } from './list-region-options.use-case.js';
import { ListSpecialEventOptionsUseCase } from './list-special-event-options.use-case.js';
import { ReorderRegionsUseCase } from './reorder-regions.use-case.js';
import { SetRegionActiveUseCase } from './set-region-active.use-case.js';
import { UpdateRegionUseCase } from './update-region.use-case.js';

const actor = { actorId: 'admin-1', ip: '10.0.0.1', userAgent: 'jest' };

const setup = () => {
  const regions = new InMemoryRegions();
  const events = new InMemorySpecialEvents();
  const audit = new FakeAudit();
  const auditService = audit as unknown as AuditService;
  const usages = new FakeUsages<DestinationEntity>();
  const registry = new DestinationUsageRegistry();
  registry.register(usages);
  const getRegion = new GetRegionUseCase(regions);
  return {
    regions,
    events,
    audit,
    usages,
    create: new CreateRegionUseCase(regions, auditService),
    update: new UpdateRegionUseCase(regions, getRegion, auditService),
    setActive: new SetRegionActiveUseCase(regions, getRegion, auditService),
    remove: new DeleteRegionUseCase(regions, getRegion, registry, auditService),
    reorder: new ReorderRegionsUseCase(regions, auditService),
    options: new ListRegionOptionsUseCase(regions),
    createEvent: new CreateSpecialEventUseCase(events, auditService),
    removeEvent: new DeleteSpecialEventUseCase(events, registry, auditService),
    eventOptions: new ListSpecialEventOptionsUseCase(events),
  };
};

describe('Regiones (HU-CRU-09)', () => {
  it('crea con slug generado, al final del orden y auditada', async () => {
    const t = setup();
    await t.create.execute({ name: 'Caribe' }, actor);
    const region = await t.create.execute({ name: ' Mediterráneo ' }, actor);
    expect(region).toMatchObject({ name: 'Mediterráneo', slug: 'mediterraneo', sortOrder: 1 });
    expect(t.audit.actions()).toEqual(['region.create', 'region.create']);
  });

  it('rechaza nombre repetido sin distinguir mayúsculas ni tildes, y slug repetido (409)', async () => {
    const t = setup();
    await t.create.execute({ name: 'Mediterráneo' }, actor);
    await expect(t.create.execute({ name: 'MEDITERRANEO', slug: 'otro' }, actor)).rejects.toThrow(
      new ConflictException('Ya existe una región con ese nombre.'),
    );
    await expect(t.create.execute({ name: 'Otra', slug: 'mediterraneo' }, actor)).rejects.toThrow(
      'Ya existe una región con ese slug.',
    );
  });

  it('rechaza un slug con formato inválido (400)', async () => {
    const t = setup();
    await expect(t.create.execute({ name: 'Caribe', slug: 'Caribe Sur' }, actor)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('al editar puede conservar su propio nombre y slug', async () => {
    const t = setup();
    const region = await t.create.execute({ name: 'Caribe' }, actor);
    await expect(
      t.update.execute(region.id, { name: 'Caribe', slug: 'caribe' }, actor),
    ).resolves.toMatchObject({ name: 'Caribe' });
  });

  it('criterio 1: usada por paquetes no se elimina, solo se desactiva', async () => {
    const t = setup();
    const region = await t.create.execute({ name: 'Caribe' }, actor);
    t.usages.set('region', region.id, 3);
    await expect(t.remove.execute(region.id, actor)).rejects.toThrow(
      new ConflictException('Está en uso en 3 paquetes; puedes desactivarla.'),
    );
    expect(t.regions.rows.has(region.id)).toBe(true);

    await t.setActive.execute(region.id, false, actor);
    expect(await t.options.execute()).toEqual([]);
  });

  it('sin uso se elimina y queda en la auditoría', async () => {
    const t = setup();
    const region = await t.create.execute({ name: 'Caribe' }, actor);
    await t.remove.execute(region.id, actor);
    expect(t.regions.rows.size).toBe(0);
    expect(t.audit.actions()).toContain('region.delete');
  });

  it('reordena solo si recibe todas las regiones una vez', async () => {
    const t = setup();
    const a = await t.create.execute({ name: 'Caribe' }, actor);
    const b = await t.create.execute({ name: 'Sudamérica' }, actor);
    await expect(t.reorder.execute([b.id], actor)).rejects.toThrow(BadRequestException);
    await t.reorder.execute([b.id, a.id], actor);
    expect((await t.options.execute()).map((r) => r.name)).toEqual(['Sudamérica', 'Caribe']);
  });
});

describe('Eventos especiales (HU-CRU-09)', () => {
  it('guarda la vigencia en UTC y exige fin ≥ inicio', async () => {
    const t = setup();
    const event = await t.createEvent.execute(
      { name: 'Cyber Day', startsOn: '2027-06-02', endsOn: '2027-06-04' },
      actor,
    );
    expect(event.slug).toBe('cyber-day');
    expect(event.startsAt?.toISOString()).toBe('2027-06-02T04:00:00.000Z');
    await expect(
      t.createEvent.execute({ name: 'Otro', startsOn: '2027-06-04', endsOn: '2027-06-02' }, actor),
    ).rejects.toThrow('La fecha de fin debe ser igual o posterior a la fecha de inicio.');
  });

  it('slug repetido (409)', async () => {
    const t = setup();
    await t.createEvent.execute({ name: 'Cyber Day', startsOn: null, endsOn: null }, actor);
    await expect(
      t.createEvent.execute({ name: 'Cyber Day', startsOn: null, endsOn: null }, actor),
    ).rejects.toThrow('Ya existe un evento con ese slug.');
  });

  it('criterio 2: un evento vencido o inactivo no aparece en el selector', async () => {
    const t = setup();
    await t.createEvent.execute(
      { name: 'Cyber Day 2026', startsOn: '2026-06-01', endsOn: '2026-06-03' },
      actor,
    );
    await t.createEvent.execute(
      { name: 'Cyber Day 2027', startsOn: '2027-06-02', endsOn: '2027-06-04' },
      actor,
    );
    await t.createEvent.execute({ name: 'Black Friday', startsOn: null, endsOn: null }, actor);
    const options = await t.eventOptions.execute(new Date('2026-12-10T12:00:00Z'));
    expect(options.map((e) => e.name).sort()).toEqual(['Black Friday', 'Cyber Day 2027']);
  });

  it('usado por paquetes no se elimina', async () => {
    const t = setup();
    const event = await t.createEvent.execute(
      { name: 'Cyber Day', startsOn: null, endsOn: null },
      actor,
    );
    t.usages.set('special_event', event.id, 1);
    await expect(t.removeEvent.execute(event.id, actor)).rejects.toThrow(
      'Está en uso en 1 paquete; puedes desactivarlo.',
    );
  });
});
