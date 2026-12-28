import { ConflictException } from '@nestjs/common';
import { FakeAudit } from '../../../../test/fakes/auth-fakes.js';
import { InMemoryInclusionItems } from '../../../../test/fakes/catalog-fakes.js';
import { FakeUsages } from '../../../../test/fakes/destination-fakes.js';
import type { AuditService } from '../../audit/application/audit.service.js';
import type { CatalogEntity } from '../domain/catalog-usage.js';
import { CatalogUsageRegistry } from './catalog-usage.registry.js';
import { CreateInclusionItemUseCase } from './create-inclusion-item.use-case.js';
import { DeleteInclusionItemUseCase } from './delete-inclusion-item.use-case.js';
import { ListInclusionItemOptionsUseCase } from './list-inclusion-item-options.use-case.js';
import { QuickCreateInclusionItemUseCase } from './quick-create-inclusion-item.use-case.js';
import { SetInclusionItemActiveUseCase } from './set-inclusion-item-active.use-case.js';

const actor = { actorId: 'agente-1', ip: null, userAgent: null };
const item = (label: string) => ({ label, icon: null, suggestedType: 'BOTH' as const });

const setup = () => {
  const items = new InMemoryInclusionItems();
  const audit = new FakeAudit();
  const auditService = audit as unknown as AuditService;
  const usages = new FakeUsages<CatalogEntity>();
  const registry = new CatalogUsageRegistry();
  registry.register(usages);
  return {
    items,
    audit,
    usages,
    create: new CreateInclusionItemUseCase(items, auditService),
    quick: new QuickCreateInclusionItemUseCase(items, auditService),
    setActive: new SetInclusionItemActiveUseCase(items, auditService),
    remove: new DeleteInclusionItemUseCase(items, registry, auditService),
    options: new ListInclusionItemOptionsUseCase(items),
  };
};

describe('Ítems Incluye / No incluye (HU-CRU-07)', () => {
  it('el texto es único sin importar mayúsculas, tildes ni espacios repetidos', async () => {
    const t = setup();
    await t.create.execute(item('Seguro de asistencia'), actor);
    await expect(t.create.execute(item('  seguro  de ASISTENCIA '), actor)).rejects.toThrow(
      new ConflictException(
        'Ya existe el ítem «Seguro de asistencia». Úsalo en lugar de crear otro.',
      ),
    );
  });

  it('criterio 2: la alta rápida propone el existente sin crear otro ni auditar', async () => {
    const t = setup();
    const first = await t.quick.execute(item('Excursiones'), actor);
    const again = await t.quick.execute(item('EXCURSIONES'), actor);
    expect(first.created).toBe(true);
    expect(again).toEqual({ created: false, item: first.item });
    expect(t.items.rows.size).toBe(1);
    expect(t.audit.entries).toHaveLength(1);
  });

  it('inactivo sale del selector; en uso no se elimina', async () => {
    const t = setup();
    const wifi = await t.create.execute(item('Wifi'), actor);
    await t.setActive.execute(wifi.id, false, actor);
    expect(await t.options.execute()).toEqual([]);
    t.usages.set('inclusion_item', wifi.id, 1);
    await expect(t.remove.execute(wifi.id, actor)).rejects.toThrow(
      'Está en uso en 1 paquete; puedes desactivarlo.',
    );
  });
});
