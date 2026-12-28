import {
  BadRequestException,
  ConflictException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { toBusinessDate } from '@atlas/shared';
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
import { SanitizeHtmlPlainTextSanitizer } from '../../../shared/text/sanitize-html-plain-text.sanitizer.js';
import type { CatalogEntity } from '../domain/catalog-usage.js';
import { CatalogUsageRegistry } from './catalog-usage.registry.js';
import { CreateShipUseCase } from './create-ship.use-case.js';
import { DeleteShipUseCase } from './delete-ship.use-case.js';
import { ListShipOptionsUseCase } from './list-ship-options.use-case.js';
import { UpdateShipUseCase } from './update-ship.use-case.js';

const actor = { actorId: 'admin-1', ip: null, userAgent: null };
const currentYear = Number(toBusinessDate(new Date()).slice(0, 4));

const setup = async () => {
  const lines = new InMemoryCruiseLines();
  const cabins = new InMemoryCabinCategories();
  const ships = new InMemoryShips(lines, cabins);
  const media = new InMemoryMedia();
  const lookup = new MediaLookupService(media);
  const sanitizer = new SanitizeHtmlPlainTextSanitizer();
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
  const input = meravigliaInput(
    line.id,
    photos.map((p) => p.id),
  );
  return {
    lines,
    cabins,
    ships,
    media,
    audit,
    usages,
    line,
    logo,
    input,
    create: new CreateShipUseCase(ships, lines, sanitizer, lookup, auditService),
    update: new UpdateShipUseCase(ships, lines, sanitizer, lookup, auditService),
    remove: new DeleteShipUseCase(ships, registry, auditService),
    options: new ListShipOptionsUseCase(ships),
  };
};

describe('Barcos (HU-CRU-02)', () => {
  it('crea MSC Meraviglia con su galería y la base calcula el ratio 38', async () => {
    const t = await setup();
    const ship = await t.create.execute(t.input, actor);
    expect(ship.spaceRatio).toBe(38);
    expect(ship.gallery).toHaveLength(4);
    expect(ship.gallery.filter((image) => image.isCover)).toHaveLength(1);
    expect(t.audit.entries[0]).toMatchObject({ action: 'ship.create', entity: 'ships' });
  });

  it('D-86: un barco fluvial se guarda sin tonelaje y queda sin ratio', async () => {
    const t = await setup();
    const ship = await t.create.execute(
      {
        ...t.input,
        name: 'Emerald Liberté',
        cruiseType: 'RIVER',
        tonnage: null,
        maxPassengers: 138,
      },
      actor,
    );
    expect(ship).toMatchObject({ cruiseType: 'RIVER', tonnage: null, spaceRatio: null });
    expect(t.audit.entries[0]?.after).toMatchObject({ cruiseType: 'RIVER', tonnage: null });
  });

  it('D-86: un barco marítimo sin tonelaje no se guarda', async () => {
    const t = await setup();
    await expect(t.create.execute({ ...t.input, tonnage: null }, actor)).rejects.toThrow(
      new BadRequestException('Escribe el tonelaje: es obligatorio en los barcos marítimos.'),
    );
  });

  it('criterio 1: con 3 fotos → "Faltan 1 foto(s): el mínimo es 4"', async () => {
    const t = await setup();
    const input = { ...t.input, images: t.input.images.slice(0, 3) };
    await expect(t.create.execute(input, actor)).rejects.toThrow(
      new UnprocessableEntityException('Faltan 1 foto(s): el mínimo es 4.'),
    );
  });

  it('criterio 1: más de 12 fotos o sin una sola portada no se guarda', async () => {
    const t = await setup();
    const extra = await Promise.all(Array.from({ length: 9 }, () => addPhoto(t.media)));
    const many = [...t.input.images, ...extra.map((p) => ({ mediaId: p.id, isCover: false }))];
    await expect(t.create.execute({ ...t.input, images: many }, actor)).rejects.toThrow(
      'Sobran 1 foto(s): el máximo es 12.',
    );
    const twoCovers = t.input.images.map((image) => ({ ...image, isCover: true }));
    await expect(t.create.execute({ ...t.input, images: twoCovers }, actor)).rejects.toThrow(
      'Marca una sola foto como portada.',
    );
  });

  it('la galería solo acepta fotos de la biblioteca (no logos SVG)', async () => {
    const t = await setup();
    const images = [...t.input.images.slice(0, 3), { mediaId: t.logo.id, isCover: false }];
    await expect(t.create.execute({ ...t.input, images }, actor)).rejects.toThrow(
      '1 archivo(s) de la galería no son fotos JPG, PNG o WEBP de hasta 8 MB.',
    );
  });

  it('criterio 2: la renovación no puede ser anterior a la construcción ni años futuros', async () => {
    const t = await setup();
    await expect(t.create.execute({ ...t.input, yearRenovated: 2010 }, actor)).rejects.toThrow(
      new BadRequestException(
        'El año de renovación debe ser igual o posterior al de construcción.',
      ),
    );
    await expect(
      t.create.execute({ ...t.input, yearBuilt: currentYear + 1 }, actor),
    ).rejects.toThrow(`El año de construcción no puede ser posterior a ${currentYear}.`);
  });

  it('D-38: la descripción se guarda como texto plano saneado de hasta 1.500 caracteres', async () => {
    const t = await setup();
    const ship = await t.create.execute(
      { ...t.input, description: '<p>Hola <b>mundo</b></p><script>alert(1)</script>' },
      actor,
    );
    expect(ship.description).toBe('Hola mundo');
    await expect(
      t.create.execute({ ...t.input, name: 'Otro', description: 'a'.repeat(1501) }, actor),
    ).rejects.toThrow('La descripción admite hasta 1500 caracteres; tiene 1501.');
    await expect(
      t.create.execute({ ...t.input, name: 'Otro', description: '<b></b>' }, actor),
    ).rejects.toThrow('Escribe la descripción del barco.');
  });

  it('nombre único dentro de la naviera; naviera inactiva no se puede elegir', async () => {
    const t = await setup();
    await t.create.execute(t.input, actor);
    await expect(
      t.create.execute({ ...t.input, name: 'msc meraviglia' }, actor),
    ).rejects.toBeInstanceOf(ConflictException);
    await t.lines.setActive(t.line.id, false);
    await expect(t.create.execute({ ...t.input, name: 'MSC Seaview' }, actor)).rejects.toThrow(
      'La naviera elegida está inactiva. Actívala o elige otra.',
    );
  });

  it('se puede editar un barco aunque su naviera ya esté inactiva', async () => {
    const t = await setup();
    const ship = await t.create.execute(t.input, actor);
    await t.lines.setActive(t.line.id, false);
    const updated = await t.update.execute(ship.id, { ...t.input, crew: 1_536 }, actor);
    expect(updated.crew).toBe(1_536);
    expect(t.audit.entries.at(-1)).toMatchObject({ action: 'ship.update' });
  });

  it('D-36: sin categorías activas no aparece en el selector del paquete', async () => {
    const t = await setup();
    const ship = await t.create.execute(t.input, actor);
    expect(await t.options.execute()).toEqual([]);
    await t.cabins.create(
      ship.id,
      { name: 'Interior', description: null, sizeMinM2: null, sizeMaxM2: null, mediaId: null },
      0,
    );
    expect((await t.options.execute()).map((s) => s.name)).toEqual(['MSC Meraviglia']);
  });

  it('en uso por paquetes no se elimina: "Está en uso en 2 paquetes; puedes desactivarlo"', async () => {
    const t = await setup();
    const ship = await t.create.execute(t.input, actor);
    t.usages.set('ship', ship.id, 2);
    await expect(t.remove.execute(ship.id, actor)).rejects.toThrow(
      new ConflictException('Está en uso en 2 paquetes; puedes desactivarlo.'),
    );
    t.usages.set('ship', ship.id, 0);
    await t.remove.execute(ship.id, actor);
    expect(t.ships.rows.size).toBe(0);
  });
});

describe('Saneado de la descripción (D-38)', () => {
  const sanitizer = new SanitizeHtmlPlainTextSanitizer();

  it('conserva párrafos y deja como máximo una línea en blanco', () => {
    expect(sanitizer.sanitize('Uno\r\n\r\n\r\n  Dos  dos\n')).toBe('Uno\n\nDos dos');
  });

  it('quita etiquetas y su contenido peligroso, y conserva los signos como texto', () => {
    expect(sanitizer.sanitize('<style>p{}</style>A & B <img src=x onerror=alert(1)> 3 < 4')).toBe(
      'A & B 3 < 4',
    );
  });
});
