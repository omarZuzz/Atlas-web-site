import { diffAuditData } from './audit-diff.js';

describe('diffAuditData (HU-CRU-52 · criterio 2)', () => {
  it('lista solo los campos que cambiaron, con su valor antes y después', () => {
    expect(
      diffAuditData(
        { title: 'MSC Meraviglia', summary: 'Caribe', durationDays: 8 },
        { title: 'MSC Meraviglia – Caribe y Bahamas', summary: 'Caribe', durationDays: 8 },
      ),
    ).toEqual([
      { path: 'title', before: 'MSC Meraviglia', after: 'MSC Meraviglia – Caribe y Bahamas' },
    ]);
  });

  it('compara las listas de objetos por id: cambios, altas y bajas', () => {
    const changes = diffAuditData(
      {
        fares: [
          { id: 'f1', cabin: 'Interior', programPriceUsd: '457.00' },
          { id: 'f2', cabin: 'Balcón', programPriceUsd: '900.00' },
        ],
      },
      {
        fares: [
          { id: 'f3', cabin: 'Suite', programPriceUsd: '1673.00' },
          { id: 'f1', cabin: 'Interior', programPriceUsd: '499.00' },
        ],
      },
    );
    expect(changes).toEqual([
      { path: 'fares[id=f1].programPriceUsd', before: '457.00', after: '499.00' },
      {
        path: 'fares[id=f2]',
        before: { id: 'f2', cabin: 'Balcón', programPriceUsd: '900.00' },
        after: null,
      },
      {
        path: 'fares[id=f3]',
        before: null,
        after: { id: 'f3', cabin: 'Suite', programPriceUsd: '1673.00' },
      },
    ]);
  });

  it('compara por posición las listas sin id y normaliza fechas y vacíos', () => {
    expect(
      diffAuditData(
        { badges: ['50% descuento'], deadline: new Date('2027-01-01T03:00:00.000Z'), note: null },
        { badges: ['50% descuento', 'Últimos cupos'], deadline: '2027-01-01T03:00:00.000Z' },
      ),
    ).toEqual([{ path: 'badges[1]', before: null, after: 'Últimos cupos' }]);
  });

  it('sin antes (creación) entrega todos los campos nuevos', () => {
    expect(diffAuditData(null, { status: 'DRAFT' })).toEqual([
      { path: 'status', before: null, after: 'DRAFT' },
    ]);
    expect(diffAuditData({ a: 1 }, { a: 1 })).toEqual([]);
  });
});
