import { describe, expect, it } from 'vitest';
import { amountToInput, isUsdAmount, normalizeAmount } from './money-input';

describe('montos escritos en el formulario', () => {
  it('acepta coma o punto decimal y miles con punto', () => {
    expect(normalizeAmount('20,5')).toBe('20.5');
    expect(normalizeAmount('1.048,50')).toBe('1048.50');
    expect(normalizeAmount(' 22.5 ')).toBe('22.5');
  });

  it('valida el formato USD de la API', () => {
    expect(isUsdAmount('20')).toBe(true);
    expect(isUsdAmount('20,55')).toBe(true);
    expect(isUsdAmount('20,555')).toBe(false);
    expect(isUsdAmount('-1')).toBe(false);
  });

  it('muestra los montos de la API sin ceros de sobra', () => {
    expect(amountToInput('20.00')).toBe('20');
    expect(amountToInput('22.50')).toBe('22,5');
    expect(amountToInput('100')).toBe('100');
    expect(amountToInput(null)).toBe('');
  });
});
