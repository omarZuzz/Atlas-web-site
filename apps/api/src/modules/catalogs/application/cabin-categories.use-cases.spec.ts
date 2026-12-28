import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { FakeAudit } from '../../../../test/fakes/auth-fakes.js';
import {
  addMedia,
  addPhoto,
  InMemoryCabinCategories,
  InMemoryCruiseLines,
  InMemoryShips,
  meravigliaInput,
} from '../../../../test/fakes/catalog-fakes.js';
import { FakeUsages } from '../../../../test/fakes/destination-fakes.js';
import { InMemoryMedia } from '../../../../test/fakes/media-fakes.js';
import type { AuditService } from '../../audit/application/audit.service.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import type { CatalogEntity } from '../domain/catalog-usage.js';
import { CatalogUsageRegistry } from './catalog-usage.registry.js';
import { CreateCabinCategoryUseCase } from './create-cabin-category.use-case.js';
import { DeleteCabinCategoryUseCase } from './delete-cabin-category.use-case.js';
import { ListCabinCategoriesUseCase } from './list-cabin-categories.use-case.js';
import { ListShipOptionsUseCase } from './list-ship-options.use-case.js';
import { ReorderCabinCategoriesUseCase } from './reorder-cabin-categories.use-case.js';
import { SetCabinCategoryActiveUseCase } from './set-cabin-category-active.use-case.js';
import { UpdateCabinCategoryUseCase } from './update-cabin-category.use-case.js';

const actor = { actorId: 'admin-1', ip: null, userAgent: null };
const cabin = (name: string, extra: Partial<Record<string, string | null>> = {}) => ({
  name,
  description: null,
  sizeMinM2: null,
  sizeMaxM2: null,
  mediaId: null,
  ...extra,
});

const setup = async () => {
  const lines = new InMemoryCruiseLines();
  const cabins = new InMemoryCabinCategories();
  const ships = new InMemoryShips(lines, cabins);
  const media = new InMemoryMedia();
  const lookup = new MediaLookupService(media);
  const audit = new FakeAudit();
  const auditService = audit as unknown as AuditService;
  const usages = new FakeUsages<CatalogEntity>();
  const registry = new CatalogUsageRegistry();
  registry.register(usages);
  const logo = await addMedia(media);
  const line = await lines.create({
    name: 'MSC Cruceros',
    logoMediaId: logo.id,
    tipsPrepaidPerNightUsd: null,
    tipsOnboardPerNightUsd: null,
    tipsNotes: null,
  });
  const photos = await Promise.all([1, 2, 3, 4].map(() => addPhoto(media)));
  const ship = await ships.create(
    meravigliaInput(
      line.id,
      photos.map((p) => p.id),
    ),
  );
  return {
    cabins,
    media,
    audit,
    usages,
    ship,
    logo,
    photo: photos[0]!,
    list: new ListCabinCategoriesUseCase(ships, cabins, lookup),
    create: new CreateCabinCategoryUseCase(ships, cabins, lookup, auditService),
    update: new UpdateCabinCategoryUseCase(cabins, lookup, auditService),
    setActive: new SetCabinCategoryActiveUseCase(cabins, lookup, auditService),
    remove: new DeleteCabinCategoryUseCase(cabins, registry, auditService),
    reorder: new ReorderCabinCategoriesUseCase(ships, cabins, auditService),
    options: new ListShipOptionsUseCase(ships),
  };
};

describe('Categorías de cabina (HU-CRU-03)', () => {
  it('crea Interior, Exterior, Balcón y Suite en orden, con foto y tamaño opcionales', async () => {
    const t = await setup();
    const interior = await t.create.execute(
      t.ship.id,
      cabin('Interior', { sizeMinM2: '12.00', sizeMaxM2: '17.00', mediaId: t.photo.id }),
      actor,
    );
    expect(interior).toMatchObject({ sortOrder: 0, media: { id: t.photo.id } });
    for (const name of ['Exterior', 'Balcón', 'Suite']) {
      await t.create.execute(t.ship.id, cabin(name), actor);
    }
    const list = await t.list.execute(t.ship.id);
    expect(list.map((c) => [c.name, c.sortOrder])).toEqual([
      ['Interior', 0],
      ['Exterior', 1],
      ['Balcón', 2],
      ['Suite', 3],
    ]);
    expect(t.audit.entries[0]).toMatchObject({ action: 'cabin_category.create' });
  });

  it('nombre único por barco (sin tildes ni mayúsculas) y tamaño máximo ≥ mínimo', async () => {
    const t = await setup();
    await t.create.execute(t.ship.id, cabin('Balcón'), actor);
    await expect(t.create.execute(t.ship.id, cabin('balcon'), actor)).rejects.toThrow(
      new ConflictException('Este barco ya tiene una categoría con ese nombre.'),
    );
    await expect(
      t.create.execute(t.ship.id, cabin('Suite', { sizeMinM2: '22', sizeMaxM2: '17' }), actor),
    ).rejects.toThrow(
      new BadRequestException('El tamaño máximo debe ser mayor o igual que el mínimo.'),
    );
  });

  it('la foto debe ser JPG, PNG o WEBP (no un logo SVG)', async () => {
    const t = await setup();
    await expect(
      t.create.execute(t.ship.id, cabin('Suite', { mediaId: t.logo.id }), actor),
    ).rejects.toThrow('La foto debe ser JPG, PNG o WEBP de hasta 8 MB.');
  });

  it('criterio 2: con tarifas no se elimina, solo se desactiva', async () => {
    const t = await setup();
    const interior = await t.create.execute(t.ship.id, cabin('Interior'), actor);
    t.usages.set('cabin_category', interior.id, 1);
    await expect(t.remove.execute(t.ship.id, interior.id, actor)).rejects.toThrow(
      new ConflictException('Está en uso en 1 paquete; puedes desactivarla.'),
    );
    await t.setActive.execute(t.ship.id, interior.id, false, actor);
    expect(t.audit.entries.at(-1)).toMatchObject({ action: 'cabin_category.deactivate' });
  });

  it('D-36: el barco sale del selector si se queda sin categorías activas', async () => {
    const t = await setup();
    const interior = await t.create.execute(t.ship.id, cabin('Interior'), actor);
    expect(await t.options.execute()).toHaveLength(1);
    await t.setActive.execute(t.ship.id, interior.id, false, actor);
    expect(await t.options.execute()).toEqual([]);
  });

  it('reordena con todas las categorías del barco; si falta alguna → 400', async () => {
    const t = await setup();
    const a = await t.create.execute(t.ship.id, cabin('Interior'), actor);
    const b = await t.create.execute(t.ship.id, cabin('Suite'), actor);
    await t.reorder.execute(t.ship.id, [b.id, a.id], actor);
    expect((await t.list.execute(t.ship.id)).map((c) => c.name)).toEqual(['Suite', 'Interior']);
    await expect(t.reorder.execute(t.ship.id, [a.id], actor)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('una categoría de otro barco o un barco inexistente → 404', async () => {
    const t = await setup();
    const a = await t.create.execute(t.ship.id, cabin('Interior'), actor);
    await expect(
      t.update.execute('otro-barco', a.id, cabin('Interior'), actor),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(t.list.execute('no-existe')).rejects.toThrow('No encontramos el barco.');
  });
});
