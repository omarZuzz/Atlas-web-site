import {
  defaultMetaDescription,
  durationIsValid,
  packageSlug,
  slugCandidate,
  PACKAGE_SLUG_MAX,
} from '@atlas/shared';
import { policyForNights } from '../../catalogs/application/catalog-lookup.service.js';
import type { CancellationPolicyRecord } from '../../catalogs/domain/cancellation-policy.js';

const policy = (
  id: string,
  minNights: number | null,
  maxNights: number | null,
  isActive = true,
): CancellationPolicyRecord => ({
  id,
  cruiseLineId: 'line-1',
  name: id,
  minNights,
  maxNights,
  isActive,
  tiers: [],
  updatedAt: new Date(),
});

describe('Reglas del paquete (HU-CRU-10)', () => {
  it('elige la política activa cuyo rango de noches incluye la duración', () => {
    const policies = [
      policy('corta', null, 14),
      policy('larga', 15, null),
      policy('vieja', 1, 30, false),
    ];
    expect(policyForNights(policies, 7)?.id).toBe('corta');
    expect(policyForNights(policies, 15)?.id).toBe('larga');
    expect(policyForNights([policy('vieja', 1, 30, false)], 7)).toBeNull();
  });

  it('slug del título y sufijos -2, -3 sin pasar el máximo', () => {
    expect(packageSlug('MSC Meraviglia – Caribe y Bahamas')).toBe(
      'msc-meraviglia-caribe-y-bahamas',
    );
    expect(slugCandidate('caribe', 1)).toBe('caribe');
    expect(slugCandidate('caribe', 3)).toBe('caribe-3');
    expect(slugCandidate('a'.repeat(PACKAGE_SLUG_MAX), 2)).toHaveLength(PACKAGE_SLUG_MAX);
  });

  it('duración: noches ≤ días y días ≥ 1; SEO recortado a 160', () => {
    expect(durationIsValid(8, 7)).toBe(true);
    expect(durationIsValid(7, 7)).toBe(true);
    expect(durationIsValid(5, 7)).toBe(false);
    expect(defaultMetaDescription('x '.repeat(200))).toHaveLength(159);
  });
});
