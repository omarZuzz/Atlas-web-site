/** Textos del módulo de tipo de cambio (español de Chile). */
export const EXCHANGE_RATE_MESSAGES = {
  staleTitle: (hours: number) => `El dólar no se actualiza hace más de ${hours} horas`,
  staleBody: (lastValid: string | null) =>
    lastValid
      ? `El último valor válido es del ${lastValid} (hora de Santiago) y se sigue usando. Revisa la fuente o carga un valor manual en Configuración › Tipo de cambio.`
      : 'Todavía no hay un dólar válido: los precios se muestran solo en USD. Revisa la fuente o carga un valor manual en Configuración › Tipo de cambio.',
  sourceFailed: (detail: string) => `La fuente no respondió correctamente: ${detail}`,
} as const;

const SANTIAGO_DATE_TIME = new Intl.DateTimeFormat('es-CL', {
  timeZone: 'America/Santiago',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** `09-12-2026, 15:30` en hora de Santiago. */
export const formatSantiago = (date: Date): string => SANTIAGO_DATE_TIME.format(date);

/** Validación de la configuración del CLP (HU-CRU-41). */
export const EXCHANGE_SETTINGS_MESSAGES = {
  spreadRange: 'El margen debe estar entre 0 % y 10 %.',
  spreadDecimals: 'El margen admite hasta 2 decimales.',
  rounding: 'Elige un redondeo: sin redondeo, a mil o a diez mil.',
  manualRange: 'El valor manual debe estar entre $500 y $2.000 por dólar.',
  manualDecimals: 'El valor manual admite hasta 4 decimales.',
} as const;
