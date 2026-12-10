import { RoleName } from '@atlas/shared';
import { buildUser, FakeAudit, FakeUsers } from '../../../../test/fakes/auth-fakes.js';
import {
  FakeFxSettings,
  FakeNotifications,
  FakeSource,
  InMemoryExchangeRates,
  SpyRevalidator,
} from '../../../../test/fakes/exchange-rate-fakes.js';
import type { AuditService } from '../../audit/application/audit.service.js';
import type { NotificationsService } from '../../notifications/application/notifications.service.js';
import type { UserAccountsService } from '../../users/application/user-accounts.service.js';
import { ExchangeRatesService } from './exchange-rates.service.js';
import type { FxSettingsReader } from './fx-settings.reader.js';
import { SyncExchangeRateUseCase } from './sync-exchange-rate.use-case.js';

const NOW = new Date('2026-12-09T15:00:00Z');
const minutes = (value: number, from = NOW) => new Date(from.getTime() + value * 60_000);
const hours = (value: number, from = NOW) => minutes(value * 60, from);

const setup = () => {
  const repository = new InMemoryExchangeRates();
  const source = new FakeSource();
  const settings = new FakeFxSettings();
  const revalidator = new SpyRevalidator();
  const notifications = new FakeNotifications();
  const audit = new FakeAudit();
  const users = new FakeUsers([
    buildUser({ id: 'admin-1', email: 'admin1@atlastravel.cl', roles: [RoleName.ADMIN] }),
    buildUser({ id: 'admin-2', email: 'admin2@atlastravel.cl', roles: [RoleName.ADMIN] }),
    buildUser({ id: 'agente-1', email: 'agente@atlastravel.cl', roles: [RoleName.AGENTE] }),
  ]);
  const reader = settings as unknown as FxSettingsReader;
  const exchangeRates = new ExchangeRatesService(repository, reader);
  const useCase = new SyncExchangeRateUseCase(
    repository,
    source,
    revalidator,
    reader,
    exchangeRates,
    users as unknown as UserAccountsService,
    notifications as unknown as NotificationsService,
    audit as unknown as AuditService,
  );
  return {
    useCase,
    repository,
    source,
    settings,
    revalidator,
    notifications,
    audit,
    exchangeRates,
  };
};

describe('SyncExchangeRateUseCase (HU-CRU-40)', () => {
  it('guarda el valor válido con su fecha y fuente (criterio 1)', async () => {
    const { useCase, repository, revalidator, audit } = setup();
    const result = await useCase.execute(NOW);

    expect(result).toEqual({
      status: 'valid',
      rate: '950.1200',
      source: 'fake',
      error: null,
      staleAlerts: 0,
    });
    expect(repository.records[0]).toMatchObject({
      rate: '950.1200',
      source: 'fake',
      observedAt: new Date('2026-12-09T03:00:00Z'),
      fetchedAt: NOW,
      isValid: true,
    });
    expect(revalidator.exchangeRate).toBe(1);
    expect(audit.actions()).toEqual(['cron.sync-exchange-rate']);
  });

  it('guarda como inválido un valor fuera de rango y sigue usando el último válido (criterio 3)', async () => {
    const { useCase, repository, source, exchangeRates } = setup();
    await useCase.execute(NOW);

    source.next = { value: 2500, observedAt: null, raw: { serie: [{ valor: 2500 }] } };
    const result = await useCase.execute(hours(1));

    expect(result).toMatchObject({ status: 'invalid', rate: null });
    expect(result.error).toContain('fuera de rango');
    expect(repository.records[1]).toMatchObject({
      isValid: false,
      rate: null,
      rawPayload: { serie: [{ valor: 2500 }] },
    });
    exchangeRates.invalidate();
    expect((await exchangeRates.current(hours(1)))?.rate).toBe('950.1200');
  });

  it('guarda el intento si la fuente falla, sin lanzar (criterio 3)', async () => {
    const { useCase, repository, source } = setup();
    source.failNetwork();
    const result = await useCase.execute(NOW);

    expect(result.status).toBe('invalid');
    expect(repository.records[0]).toMatchObject({
      isValid: false,
      errorMessage: 'La fuente no respondió correctamente: no se pudo conectar',
    });
  });

  it('no consulta la fuente si el último intento es más reciente que fx.refresh_minutes (D-28)', async () => {
    const { useCase, source, audit } = setup();
    await useCase.execute(NOW);
    const skipped = await useCase.execute(minutes(10));

    expect(skipped.status).toBe('skipped');
    expect(source.calls).toBe(1);
    expect(audit.actions()).toHaveLength(1);
    // Un Cron Job cada 30 minutos no se salta vueltas aunque llegue unos segundos antes.
    expect((await useCase.execute(minutes(29.5))).status).toBe('valid');
  });

  it('revalida el sitio solo cuando cambia el valor', async () => {
    const { useCase, revalidator } = setup();
    await useCase.execute(NOW);
    await useCase.execute(hours(1));
    expect(revalidator.exchangeRate).toBe(1);
  });

  it('avisa a cada administrador una vez por día si el dólar tiene más de 24 horas (criterio 4)', async () => {
    const { useCase, source, notifications } = setup();
    await useCase.execute(NOW);
    source.failNetwork();

    expect((await useCase.execute(hours(23))).staleAlerts).toBe(0);
    expect((await useCase.execute(hours(25))).staleAlerts).toBe(2);
    expect((await useCase.execute(hours(26))).staleAlerts).toBe(0); // mismo día en Santiago

    expect(notifications.created.map((n) => n.dedupeKey)).toEqual([
      'admin-1:FX_STALE:2026-12-10',
      'admin-2:FX_STALE:2026-12-10',
    ]);
    expect(notifications.created[0]).toMatchObject({ type: 'FX_STALE', userId: 'admin-1' });
    expect(notifications.created[0]?.body).toContain('09-12-2026');

    expect((await useCase.execute(hours(49))).staleAlerts).toBe(2); // al día siguiente
  });

  it('avisa aunque nunca haya habido un valor válido', async () => {
    const { useCase, source, notifications } = setup();
    source.next = { value: 'NaN', observedAt: null, raw: null };
    expect((await useCase.execute(NOW)).staleAlerts).toBe(2);
    expect(notifications.created[0]?.body).toContain('Todavía no hay un dólar válido');
  });

  it('respeta fx.stale_alert_hours', async () => {
    const { useCase, source, settings } = setup();
    settings.value.staleAlertHours = 48;
    await useCase.execute(NOW);
    source.failNetwork();
    expect((await useCase.execute(hours(30))).staleAlerts).toBe(0);
  });
});
