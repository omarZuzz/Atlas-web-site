import { ConflictException, UnprocessableEntityException } from '@nestjs/common';
import { FakeAudit } from '../../../../test/fakes/auth-fakes.js';
import { addPhoto, InMemoryPorts } from '../../../../test/fakes/catalog-fakes.js';
import { FakeUsages } from '../../../../test/fakes/destination-fakes.js';
import { InMemoryMedia } from '../../../../test/fakes/media-fakes.js';
import type { AuditService } from '../../audit/application/audit.service.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import type { CatalogEntity } from '../domain/catalog-usage.js';
import { CatalogUsageRegistry } from './catalog-usage.registry.js';
import { CreatePortUseCase } from './create-port.use-case.js';
import { DeletePortUseCase } from './delete-port.use-case.js';
import { SuggestPortsUseCase } from './suggest-ports.use-case.js';
import { UpdatePortUseCase } from './update-port.use-case.js';

const actor = { actorId: 'admin-1', ip: null, userAgent: null };

const setup = async () => {
  const ports = new InMemoryPorts();
  const media = new InMemoryMedia();
  const lookup = new MediaLookupService(media);
  const audit = new FakeAudit();
  const auditService = audit as unknown as AuditService;
  const usages = new FakeUsages<CatalogEntity>();
  const registry = new CatalogUsageRegistry();
  registry.register(usages);
  const photo = await addPhoto(media);
  const input = {
    name: 'Ocean Cay MSC Marine Reserve',
    countryCode: 'bs',
    shortDescription: null,
    mapUrl: null,
    mediaIds: [photo.id],
  };
  return {
    ports,
    audit,
    usages,
    input,
    create: new CreatePortUseCase(ports, lookup, auditService),
    update: new UpdatePortUseCase(ports, lookup, auditService),
    remove: new DeletePortUseCase(ports, registry, auditService),
    suggest: new SuggestPortsUseCase(ports),
  };
};

describe('Puertos (HU-CRU-04)', () => {
  it('crea el puerto con el país en mayúsculas y lo sugiere sin tildes ni mayúsculas', async () => {
    const t = await setup();
    const port = await t.create.execute(t.input, actor);
    expect(port.countryCode).toBe('BS');
    expect((await t.suggest.execute('OCEAN')).map((p) => p.id)).toEqual([port.id]);
    expect(t.audit.entries[0]).toMatchObject({ action: 'port.create', entity: 'ports' });
  });

  it('el mismo nombre en el mismo país se rechaza; en otro país, no', async () => {
    const t = await setup();
    await t.create.execute(t.input, actor);
    await expect(
      t.create.execute({ ...t.input, name: 'ocean cay msc marine reserve' }, actor),
    ).rejects.toThrow(
      new ConflictException(
        'Ya existe el puerto «Ocean Cay MSC Marine Reserve» en Bahamas. Búscalo en la lista.',
      ),
    );
    await expect(t.create.execute({ ...t.input, countryCode: 'US' }, actor)).resolves.toBeDefined();
  });

  it('exige al menos una imagen', async () => {
    const t = await setup();
    await expect(t.create.execute({ ...t.input, mediaIds: [] }, actor)).rejects.toThrow(
      new UnprocessableEntityException('Faltan 1 imagen(es): el mínimo es 1.'),
    );
  });

  it('se puede editar sin cambiar el nombre (no choca consigo mismo)', async () => {
    const t = await setup();
    const port = await t.create.execute(t.input, actor);
    const updated = await t.update.execute(
      port.id,
      { ...t.input, shortDescription: 'Isla privada de MSC.' },
      actor,
    );
    expect(updated.shortDescription).toBe('Isla privada de MSC.');
  });

  it('criterio 3: en uso solo se desactiva', async () => {
    const t = await setup();
    const port = await t.create.execute(t.input, actor);
    t.usages.set('port', port.id, 1);
    await expect(t.remove.execute(port.id, actor)).rejects.toThrow(
      'Está en uso en 1 paquete; puedes desactivarlo.',
    );
  });
});
