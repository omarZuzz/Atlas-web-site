import {
  FakeFxSettings,
  InMemoryExchangeRates,
} from '../../../../test/fakes/exchange-rate-fakes.js';
import { ExchangeRatesService } from './exchange-rates.service.js';
import type { FxSettingsReader } from './fx-settings.reader.js';

const NOW = new Date('2026-12-09T15:00:00Z');
const minutes = (value: number) => new Date(NOW.getTime() + value * 60_000);

const setup = () => {
  const repository = new InMemoryExchangeRates();
  const settings = new FakeFxSettings();
  const service = new ExchangeRatesService(repository, settings as unknown as FxSettingsReader);
  const addValid = (rate: string, fetchedAt = NOW) =>
    repository.save({
      rate,
      source: 'mindicador.cl',
      observedAt: new Date('2026-12-09T03:00:00Z'),
      fetchedAt,
      isValid: true,
      errorMessage: null,
      rawPayload: null,
    });
  return { repository, settings, service, addValid };
};

describe('ExchangeRatesService.current()', () => {
  it('devuelve null si no hay ningún valor válido (HU-CRU-14 · criterio 3)', async () => {
    const { service } = setup();
    expect(await service.current(NOW)).toBeNull();
  });

  it('devuelve el último válido con la configuración de conversión', async () => {
    const { service, addValid, settings } = setup();
    settings.value.spreadPct = 2;
    await addValid('950.1200');
    expect(await service.current(NOW)).toEqual({
      rate: '950.1200',
      spreadPct: 2,
      rounding: 'THOUSAND',
      referenceAt: '2026-12-09T03:00:00.000Z',
      source: 'mindicador.cl',
      isManual: false,
    });
  });

  it('usa el valor manual si está activo, con la fecha en que se guardó (HU-CRU-41, D-30)', async () => {
    const { service, addValid, settings } = setup();
    await addValid('950.1200');
    settings.value.manualRate = '980.0000';
    settings.value.manualRateUpdatedAt = new Date('2026-12-08T12:00:00Z');
    expect(await service.current(NOW)).toMatchObject({
      rate: '980.0000',
      source: 'manual',
      isManual: true,
      referenceAt: '2026-12-08T12:00:00.000Z',
    });
  });

  it('guarda el resultado en memoria 5 minutos y se puede invalidar (criterio 2)', async () => {
    const { service, addValid } = setup();
    await addValid('950.1200');
    await service.current(NOW);

    await addValid('960.0000', minutes(1));
    expect((await service.current(minutes(4)))?.rate).toBe('950.1200');
    expect((await service.current(minutes(5)))?.rate).toBe('960.0000');

    await addValid('970.0000', minutes(6));
    service.invalidate();
    expect((await service.current(minutes(6)))?.rate).toBe('970.0000');
  });
});
