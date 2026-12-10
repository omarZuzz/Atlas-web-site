import { FX_SETTING_KEYS, parseFxSettings } from './fx-settings.js';

const at = new Date('2026-12-09T12:00:00Z');
const settings = (values: Record<string, unknown>) =>
  new Map(Object.entries(values).map(([key, value]) => [key, { value, updatedAt: at }]));

describe('parseFxSettings', () => {
  it('usa valores por defecto si faltan claves o son inválidas', () => {
    expect(parseFxSettings(new Map())).toEqual({
      refreshMinutes: 30,
      staleAlertHours: 24,
      spreadPct: 0,
      rounding: 'THOUSAND',
      manualRate: null,
      manualRateUpdatedAt: null,
    });
    expect(
      parseFxSettings(
        settings({ [FX_SETTING_KEYS.rounding]: 'CIEN', [FX_SETTING_KEYS.spreadPct]: -1 }),
      ),
    ).toMatchObject({ rounding: 'THOUSAND', spreadPct: 0 });
  });

  it('lee el valor manual con su fecha (D-30)', () => {
    expect(
      parseFxSettings(
        settings({ [FX_SETTING_KEYS.manualRate]: 955.5, [FX_SETTING_KEYS.spreadPct]: 2.5 }),
      ),
    ).toMatchObject({ manualRate: '955.5000', manualRateUpdatedAt: at, spreadPct: 2.5 });
    expect(parseFxSettings(settings({ [FX_SETTING_KEYS.manualRate]: null })).manualRate).toBeNull();
  });
});
