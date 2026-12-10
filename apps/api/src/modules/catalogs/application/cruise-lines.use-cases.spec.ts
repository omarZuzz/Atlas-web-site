import { ConflictException, UnprocessableEntityException } from '@nestjs/common';
import { FakeAudit } from '../../../../test/fakes/auth-fakes.js';
import {
  addMedia,
  InMemoryCancellationPolicies,
  InMemoryCruiseLines,
  MSC_TIERS,
} from '../../../../test/fakes/catalog-fakes.js';
import { FakeUsages } from '../../../../test/fakes/destination-fakes.js';
import { InMemoryMedia } from '../../../../test/fakes/media-fakes.js';
import type { AuditService } from '../../audit/application/audit.service.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import type { CatalogEntity } from '../domain/catalog-usage.js';
import { CatalogUsageRegistry } from './catalog-usage.registry.js';
import { CreateCancellationPolicyUseCase } from './create-cancellation-policy.use-case.js';
import { CreateCruiseLineUseCase } from './create-cruise-line.use-case.js';
import { DeleteCancellationPolicyUseCase } from './delete-cancellation-policy.use-case.js';
import { DeleteCruiseLineUseCase } from './delete-cruise-line.use-case.js';
import { ListCruiseLineOptionsUseCase } from './list-cruise-line-options.use-case.js';
import { SetCruiseLineActiveUseCase } from './set-cruise-line-active.use-case.js';
import { UpdateCancellationPolicyUseCase } from './update-cancellation-policy.use-case.js';

const actor = { actorId: 'admin-1', ip: null, userAgent: null };

const setup = async () => {
  const lines = new InMemoryCruiseLines();
  const policies = new InMemoryCancellationPolicies();
  const media = new InMemoryMedia();
  const lookup = new MediaLookupService(media);
  const audit = new FakeAudit();
  const auditService = audit as unknown as AuditService;
  const usages = new FakeUsages<CatalogEntity>();
  const registry = new CatalogUsageRegistry();
  registry.register(usages);
  const logo = await addMedia(media);
  const input = {
    name: 'Virgin Voyages',
    logoMediaId: logo.id,
    tipsPrepaidPerNightUsd: '20.00',
    tipsOnboardPerNightUsd: '22.00',
    tipsNotes: null,
  };
  return {
    lines,
    policies,
    media,
    audit,
    usages,
    input,
    create: new CreateCruiseLineUseCase(lines, lookup, auditService),
    setActive: new SetCruiseLineActiveUseCase(lines, lookup, auditService),
    remove: new DeleteCruiseLineUseCase(lines, auditService),
    options: new ListCruiseLineOptionsUseCase(lines),
    createPolicy: new CreateCancellationPolicyUseCase(lines, policies, auditService),
    updatePolicy: new UpdateCancellationPolicyUseCase(policies, auditService),
    removePolicy: new DeleteCancellationPolicyUseCase(policies, registry, auditService),
  };
};

describe('Navieras (HU-CRU-01)', () => {
  it('criterio 1: crea la naviera con su logo y queda en el selector de barcos', async () => {
    const t = await setup();
    const line = await t.create.execute(t.input, actor);
    expect(line).toMatchObject({ name: 'Virgin Voyages', isActive: true, shipCount: 0 });
    expect(line.logo?.mimeType).toBe('image/svg+xml');
    expect((await t.options.execute()).map((l) => l.name)).toEqual(['Virgin Voyages']);
    expect(t.audit.actions()).toEqual(['cruise_line.create']);
  });

  it('criterio 2: nombre repetido → "Ya existe una naviera con ese nombre"', async () => {
    const t = await setup();
    await t.create.execute(t.input, actor);
    await expect(t.create.execute({ ...t.input, name: 'virgin voyages' }, actor)).rejects.toThrow(
      new ConflictException('Ya existe una naviera con ese nombre.'),
    );
  });

  it('el logo debe existir y ser SVG, PNG o WEBP de hasta 2 MB', async () => {
    const t = await setup();
    const jpg = await addMedia(t.media, { mimeType: 'image/jpeg' });
    const heavy = await addMedia(t.media, { sizeBytes: 3 * 1024 * 1024 });
    for (const logoMediaId of [jpg.id, heavy.id]) {
      await expect(t.create.execute({ ...t.input, logoMediaId }, actor)).rejects.toThrow(
        'El logo debe ser SVG, PNG o WEBP de hasta 2 MB.',
      );
    }
    await expect(t.create.execute({ ...t.input, logoMediaId: 'no-existe' }, actor)).rejects.toThrow(
      UnprocessableEntityException,
    );
  });

  it('criterio 3: con barcos no se elimina; criterio 4: inactiva sale del selector', async () => {
    const t = await setup();
    const line = await t.create.execute(t.input, actor);
    t.lines.ships.set(line.id, 2);
    await expect(t.remove.execute(line.id, actor)).rejects.toThrow(
      'Tiene 2 barcos; puedes desactivarla.',
    );
    await t.setActive.execute(line.id, false, actor);
    expect(await t.options.execute()).toEqual([]);
    expect(t.lines.rows.has(line.id)).toBe(true);
  });
});

describe('Políticas de cancelación de la naviera', () => {
  const policy = (overrides = {}) => ({
    name: 'Menos de 15 noches',
    minNights: null,
    maxNights: 14,
    isActive: true,
    tiers: MSC_TIERS.map((tier) => ({ ...tier })),
    ...overrides,
  });

  it('guarda los tramos de más días a menos', async () => {
    const t = await setup();
    const line = await t.create.execute(t.input, actor);
    const saved = await t.createPolicy.execute(
      line.id,
      policy({ tiers: [...MSC_TIERS].reverse().map((tier) => ({ ...tier })) }),
      actor,
    );
    expect(saved.tiers.map((tier) => tier.daysBeforeMin)).toEqual([60, 30, 22, 15, 8, 0]);
  });

  it('rechaza tramos con hueco (422) indicando los días', async () => {
    const t = await setup();
    const line = await t.create.execute(t.input, actor);
    const tiers = MSC_TIERS.filter((tier) => tier.daysBeforeMin !== 22).map((tier) => ({
      ...tier,
    }));
    await expect(t.createPolicy.execute(line.id, policy({ tiers }), actor)).rejects.toMatchObject({
      response: { message: ['Hay un hueco: faltan los días 22 a 29.'] },
    });
  });

  it('no se solapa con otra política activa de la naviera', async () => {
    const t = await setup();
    const line = await t.create.execute(t.input, actor);
    await t.createPolicy.execute(line.id, policy(), actor);
    await expect(
      t.createPolicy.execute(
        line.id,
        policy({ name: 'Larga', minNights: 10, maxNights: null }),
        actor,
      ),
    ).rejects.toThrow(
      'Se solapa con la política «Menos de 15 noches» (hasta 14 noches). Ajusta el rango de noches.',
    );
    const long = await t.createPolicy.execute(
      line.id,
      policy({ name: '15 noches o más', minNights: 15, maxNights: null }),
      actor,
    );
    await expect(
      t.updatePolicy.execute(
        line.id,
        long.id,
        policy({ ...long, maxNights: null, minNights: 15, name: 'Editada' }),
        actor,
      ),
    ).resolves.toMatchObject({ name: 'Editada' });
  });

  it('en uso por paquetes no se elimina', async () => {
    const t = await setup();
    const line = await t.create.execute(t.input, actor);
    const saved = await t.createPolicy.execute(line.id, policy(), actor);
    t.usages.set('cancellation_policy', saved.id, 4);
    await expect(t.removePolicy.execute(line.id, saved.id, actor)).rejects.toThrow(
      'Está en uso en 4 paquetes; puedes desactivarla.',
    );
    await expect(t.removePolicy.execute('otra-naviera', saved.id, actor)).rejects.toThrow(
      'No encontramos la política de cancelación.',
    );
  });
});
