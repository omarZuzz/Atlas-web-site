import {
  describeTierIssue,
  nightRangesOverlap,
  validateCancellationTiers,
  type CancellationTierInput,
} from '@atlas/shared';
import { MSC_TIERS } from '../../../../test/fakes/catalog-fakes.js';

const tier = (
  daysBeforeMin: number,
  daysBeforeMax: number | null,
  penaltyValue = '10',
): CancellationTierInput => ({
  daysBeforeMin,
  daysBeforeMax,
  penaltyType: 'PERCENT_OF_TOTAL',
  penaltyValue,
});
const messages = (tiers: CancellationTierInput[]) =>
  validateCancellationTiers(tiers).map(describeTierIssue);

describe('Tramos de cancelación (HU-CRU-01, HU-CRU-22 · criterio 2)', () => {
  it('acepta el ejemplo de MSC en cualquier orden', () => {
    expect(validateCancellationTiers([...MSC_TIERS])).toEqual([]);
    expect(validateCancellationTiers([...MSC_TIERS].reverse())).toEqual([]);
  });

  it('exige empezar en el día 0', () => {
    expect(messages([tier(5, null)])).toEqual([
      'Falta cubrir del día 0 al 4: el primer tramo debe empezar en el día 0.',
    ]);
  });

  it('indica el hueco con los días que faltan', () => {
    expect(messages([tier(0, 7), tier(15, null)])).toEqual([
      'Hay un hueco: faltan los días 8 a 14.',
    ]);
    expect(messages([tier(0, 7), tier(9, null)])).toEqual(['Hay un hueco: falta el día 8.']);
  });

  it('indica el solape con los dos tramos', () => {
    expect(messages([tier(0, 10), tier(8, null)])).toEqual([
      'Los tramos 0 a 10 días y 8 días o más se solapan.',
    ]);
    expect(messages([tier(0, null), tier(30, null)])).toEqual([
      'Los tramos 0 días o más y 30 días o más se solapan.',
    ]);
  });

  it('el último tramo queda abierto ("o más")', () => {
    expect(messages([tier(0, 7), tier(8, 59)])).toEqual([
      'El último tramo (8 a 59 días) debe quedar abierto: deja "Hasta" vacío para cubrir "o más".',
    ]);
  });

  it('valida cada tramo y que haya al menos uno', () => {
    expect(messages([])).toEqual(['Agrega al menos un tramo.']);
    expect(messages([tier(10, 5), tier(0, null, '120')])).toEqual([
      'En el tramo 1, "Hasta" debe ser mayor o igual que "Desde".',
      'En el tramo 2, el porcentaje no puede superar 100.',
    ]);
  });
});

describe('Rangos de noches de las políticas', () => {
  it('detecta solapes, con límites abiertos', () => {
    const short = { minNights: null, maxNights: 14 };
    const long = { minNights: 15, maxNights: null };
    expect(nightRangesOverlap(short, long)).toBe(false);
    expect(nightRangesOverlap(short, { minNights: 14, maxNights: 20 })).toBe(true);
    expect(nightRangesOverlap({ minNights: null, maxNights: null }, long)).toBe(true);
  });
});
