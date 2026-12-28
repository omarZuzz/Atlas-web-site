import { describe, expect, it } from 'vitest';
import {
  durationFromItinerary,
  sameGeneral,
  toGeneralDraft,
  toGeneralRequest,
  validateCreate,
  validateGeneral,
} from './package-general-state';
import { detail, pdf } from './package-detail.fixture';

describe('paso 1 · datos generales', () => {
  it('precarga el SEO desde el título y el resumen, y la naviera del barco', () => {
    const draft = toGeneralDraft(detail);
    expect(draft.cruiseLineId).toBe('line-1');
    expect(draft.metaTitle).not.toBe('');
    expect(draft.metaDescription).toContain('Siete noches');
    expect(validateGeneral(draft)).toEqual({});
  });

  it('detecta los cambios sin guardar', () => {
    const draft = toGeneralDraft(detail);
    expect(sameGeneral(draft, toGeneralDraft(detail))).toBe(true);
    expect(sameGeneral(draft, { ...draft, title: 'Otro título' })).toBe(false);
  });

  it('rechaza un slug con mayúsculas o espacios', () => {
    const draft = { ...toGeneralDraft(detail), slug: 'Caribe y Bahamas' };
    expect(validateGeneral(draft).slug).toBe('invalid');
  });

  it('rechaza más noches que días', () => {
    const draft = { ...toGeneralDraft(detail), durationDays: '7', durationNights: '8' };
    expect(validateGeneral(draft).duration).toBe('invalid');
  });

  it('rechaza etiquetas repetidas o vacías, y más de cuatro', () => {
    const base = toGeneralDraft(detail);
    expect(validateGeneral({ ...base, badges: ['Wifi', 'wifi'] }).badges).toBe('invalid');
    expect(validateGeneral({ ...base, badges: ['  '] }).badges).toBe('invalid');
    expect(validateGeneral({ ...base, badges: ['a', 'b', 'c', 'd', 'e'] }).badges).toBe('invalid');
    expect(validateGeneral({ ...base, badges: ['Wifi', 'Bebidas'] }).badges).toBeUndefined();
  });

  it('no admite PDF de la biblioteca y enlace a la vez', () => {
    const draft = { ...toGeneralDraft(detail), pdf, pdfUrl: 'https://atlas.cl/programa.pdf' };
    expect(validateGeneral(draft).pdf).toBe('invalid');
  });

  it('arma la petición con el updatedAt leído y sin espacios de más', () => {
    const draft = { ...toGeneralDraft(detail), title: '  Caribe  ', badges: [' Wifi  gratis '] };
    const request = toGeneralRequest(draft, detail.updatedAt);
    expect(request.updatedAt).toBe(detail.updatedAt);
    expect(request.title).toBe('Caribe');
    expect(request.badges).toEqual(['Wifi gratis']);
    expect(request.specialEventId).toBeNull();
    expect(request.departurePortId).toBe('port-1');
  });
});

describe('alta del paquete (D-47)', () => {
  const valid = {
    cruiseLineId: 'line-1',
    shipId: 'ship-1',
    title: 'Caribe',
    regionId: 'region-1',
    port: { id: 'port-1', name: 'Miami', countryCode: 'US' },
    durationNights: '7',
  };

  it('acepta naviera, barco, título, región, puerto y noches', () => {
    expect(validateCreate(valid)).toEqual({});
  });

  it('pide noches enteras dentro del rango', () => {
    expect(validateCreate({ ...valid, durationNights: '0' }).durationNights).toBe('invalid');
    expect(validateCreate({ ...valid, durationNights: '7.5' }).durationNights).toBe('invalid');
  });

  it('marca los obligatorios', () => {
    const errors = validateCreate({
      ...valid,
      cruiseLineId: '',
      shipId: '',
      title: ' ',
      port: null,
    });
    expect(errors).toMatchObject({
      cruiseLineId: 'required',
      shipId: 'required',
      title: 'required',
      port: 'required',
    });
  });
});

describe('paso 1 · duración manual (D-57)', () => {
  const day = {
    dayType: 'PORT' as const,
    port: null,
    arrivalTime: null,
    departureTime: null,
    note: null,
    image: null,
    descriptionOverride: null,
  };
  it('con 2 días o más en el itinerario, la duración no se edita salvo que sea manual', () => {
    const withDays = { ...detail, itineraryDays: [day, day] };
    expect(durationFromItinerary(withDays, false)).toBe(true);
    expect(durationFromItinerary(withDays, true)).toBe(false);
    expect(durationFromItinerary(detail, false)).toBe(false);
    expect(
      toGeneralRequest({ ...toGeneralDraft(detail), durationIsManual: true }, 'v').durationIsManual,
    ).toBe(true);
  });
});
