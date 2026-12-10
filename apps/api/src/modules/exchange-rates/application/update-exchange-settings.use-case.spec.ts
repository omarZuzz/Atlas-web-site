import { FakeAudit } from '../../../../test/fakes/auth-fakes.js';
import {
  InMemoryExchangeRates,
  InMemorySystemSettings,
  SpyRevalidator,
} from '../../../../test/fakes/exchange-rate-fakes.js';
import type { AuditService } from '../../audit/application/audit.service.js';
import type { SystemSettingsService } from '../../settings/application/system-settings.service.js';
import { ExchangeRatesService } from './exchange-rates.service.js';
import { FxSettingsReader } from './fx-settings.reader.js';
import { GetExchangeSettingsUseCase } from './get-exchange-settings.use-case.js';
import {
  UpdateExchangeSettingsUseCase,
  type UpdateExchangeSettingsCommand,
} from './update-exchange-settings.use-case.js';

const setup = async () => {
  const store = new InMemorySystemSettings();
  const settings = store as unknown as SystemSettingsService;
  const repository = new InMemoryExchangeRates();
  await repository.save({
    rate: '950.0000',
    source: 'mindicador.cl',
    observedAt: new Date('2026-12-09T03:00:00Z'),
    fetchedAt: new Date('2026-12-09T12:00:00Z'),
    isValid: true,
    errorMessage: null,
    rawPayload: null,
  });
  const reader = new FxSettingsReader(settings);
  const exchangeRates = new ExchangeRatesService(repository, reader);
  const audit = new FakeAudit();
  const revalidator = new SpyRevalidator();
  const useCase = new UpdateExchangeSettingsUseCase(
    settings,
    reader,
    exchangeRates,
    new GetExchangeSettingsUseCase(reader, exchangeRates),
    audit as unknown as AuditService,
    revalidator,
  );
  return { useCase, store, audit, revalidator, exchangeRates };
};

const command = (
  overrides: Partial<UpdateExchangeSettingsCommand> = {},
): UpdateExchangeSettingsCommand => ({
  spreadPct: 0,
  rounding: 'THOUSAND',
  manualRate: null,
  actorId: 'admin-1',
  ip: '10.0.0.1',
  userAgent: 'jest',
  ...overrides,
});

describe('UpdateExchangeSettingsUseCase (HU-CRU-41)', () => {
  it('guarda solo lo que cambió, con quién lo hizo y en la auditoría (criterio 5)', async () => {
    const { useCase, store, audit } = await setup();
    const result = await useCase.execute(command({ spreadPct: 2 }));

    expect(store.store.get('fx.spread_pct')).toMatchObject({ value: 2, updatedById: 'admin-1' });
    expect(store.store.get('fx.rounding')?.updatedById).toBeNull();
    expect(audit.entries).toEqual([
      expect.objectContaining({
        action: 'settings.exchange.update',
        userId: 'admin-1',
        before: { spreadPct: 0, rounding: 'THOUSAND', manualRate: null },
        after: { spreadPct: 2, rounding: 'THOUSAND', manualRate: null },
      }),
    ]);
    expect(result).toMatchObject({ spreadPct: 2, current: { rate: '950.0000', spreadPct: 2 } });
  });

  it('actualiza los precios del sitio sin editar paquetes (criterio 3)', async () => {
    const { useCase, revalidator, exchangeRates } = await setup();
    await exchangeRates.current(); // deja la caché cargada con la configuración anterior
    const result = await useCase.execute(command({ rounding: 'TEN_THOUSAND' }));

    expect(result.current?.rounding).toBe('TEN_THOUSAND');
    expect(revalidator.exchangeRate).toBe(1);
  });

  it('el valor manual reemplaza al automático y se marca como manual (criterio 4)', async () => {
    const { useCase } = await setup();
    const result = await useCase.execute(command({ manualRate: 980.5 }));
    expect(result.manualRate).toBe('980.5000');
    expect(result.current).toMatchObject({ rate: '980.5000', isManual: true, source: 'manual' });

    const back = await useCase.execute(command({ manualRate: null }));
    expect(back.current).toMatchObject({ rate: '950.0000', isManual: false });
  });

  it('no toca nada si no hubo cambios (la fecha del valor manual se mantiene, D-30)', async () => {
    const { useCase, store, audit, revalidator } = await setup();
    await useCase.execute(command({ manualRate: 980 }));
    const savedAt = store.store.get('fx.manual_rate')?.updatedAt;

    store.now = new Date('2026-12-10T10:00:00Z');
    await useCase.execute(command({ manualRate: 980 }));

    expect(store.store.get('fx.manual_rate')?.updatedAt).toEqual(savedAt);
    expect(audit.entries).toHaveLength(1);
    expect(revalidator.exchangeRate).toBe(1);
  });
});
