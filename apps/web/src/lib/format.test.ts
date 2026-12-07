import { describe, expect, it } from 'vitest';
import { formatUsd } from './format';

describe('formatUsd', () => {
  it('usa punto de miles y sufijo USD (es-CL)', () => {
    expect(formatUsd(1048)).toBe('$1.048 USD');
    expect(formatUsd(890)).toBe('$890 USD');
  });
});
