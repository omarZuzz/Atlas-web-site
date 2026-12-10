import { ConflictException, NotFoundException } from '@nestjs/common';
import { FakeAudit } from '../../../../test/fakes/auth-fakes.js';
import { InMemoryMedia, InMemoryStorage, pngOf } from '../../../../test/fakes/media-fakes.js';
import type { AuditService } from '../../audit/application/audit.service.js';
import { DeleteMediaUseCase } from './delete-media.use-case.js';
import { MediaUsageRegistry } from './media-usage.registry.js';
import { UpdateMediaAltTextUseCase } from './update-media-alt-text.use-case.js';

const KEY = 'media/2026/12/0f8fad5b-d9cb-469f-a165-70867728950e.png';

const setup = async () => {
  const repository = new InMemoryMedia();
  const storage = new InMemoryStorage();
  const audit = new FakeAudit();
  const registry = new MediaUsageRegistry();
  await storage.put(KEY, pngOf(10, 10));
  const media = await repository.create({
    url: storage.url(KEY),
    storageKey: KEY,
    originalName: 'logo.png',
    mimeType: 'image/png',
    sizeBytes: 33,
    width: 10,
    height: 10,
    altText: null,
    uploadedById: 'admin-1',
  });
  const remove = new DeleteMediaUseCase(
    repository,
    storage,
    registry,
    audit as unknown as AuditService,
  );
  return { repository, storage, audit, registry, media, remove };
};

const actor = { userId: 'admin-1', ip: null, userAgent: null };

describe('DeleteMediaUseCase (HU-CRU-50 · criterio 5)', () => {
  it('no elimina un archivo en uso y lista dónde se usa (409)', async () => {
    const { remove, registry, media, repository, storage } = await setup();
    registry.register({
      findUsages: (id) =>
        Promise.resolve(id === media.id ? [{ label: 'Naviera «MSC Cruceros» (logo)' }] : []),
    });
    registry.register({
      findUsages: () => Promise.resolve([{ label: 'Paquete «Caribe y Bahamas» (portada)' }]),
    });

    const attempt = remove.execute({ id: media.id, ...actor });
    await expect(attempt).rejects.toBeInstanceOf(ConflictException);
    await expect(remove.execute({ id: media.id, ...actor })).rejects.toThrow(
      'No se puede eliminar: el archivo se usa en 2 lugar(es): Naviera «MSC Cruceros» (logo); Paquete «Caribe y Bahamas» (portada).',
    );
    expect(repository.files.size).toBe(1);
    expect(storage.objects.size).toBe(1);
  });

  it('elimina el registro y el archivo si nadie lo usa, y audita', async () => {
    const { remove, media, repository, storage, audit } = await setup();
    await remove.execute({ id: media.id, ...actor });
    expect(repository.files.size).toBe(0);
    expect(storage.objects.size).toBe(0);
    expect(audit.actions()).toEqual(['media.delete']);
  });

  it('404 si el archivo no existe', async () => {
    const { remove } = await setup();
    await expect(remove.execute({ id: 'no-existe', ...actor })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

describe('UpdateMediaAltTextUseCase', () => {
  it('actualiza el texto alternativo y audita solo si cambió', async () => {
    const { repository, audit, media } = await setup();
    const update = new UpdateMediaAltTextUseCase(repository, audit as unknown as AuditService);
    await expect(
      update.execute({ id: media.id, altText: ' Logo MSC ', ...actor }),
    ).resolves.toMatchObject({ altText: 'Logo MSC' });
    await update.execute({ id: media.id, altText: 'Logo MSC', ...actor });
    expect(audit.actions()).toEqual(['media.update']);
  });
});
