/** Zona horaria de negocio (las fechas se guardan en UTC). */
export const BUSINESS_TIME_ZONE = 'America/Santiago';

/** Fecha de calendario `AAAA-MM-DD`. */
export const BUSINESS_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const parts = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

const read = (instant: Date) => {
  const map = Object.fromEntries(parts.formatToParts(instant).map((p) => [p.type, p.value]));
  return {
    date: `${map.year}-${map.month}-${map.day}`,
    asUtc: Date.UTC(
      Number(map.year),
      Number(map.month) - 1,
      Number(map.day),
      Number(map.hour),
      Number(map.minute),
      Number(map.second),
    ),
  };
};

/** Fecha de calendario en Santiago de un instante (`2026-12-09`). */
export const toBusinessDate = (instant: Date): string => read(instant).date;

/** `true` si el texto es una fecha `AAAA-MM-DD` que existe en el calendario. */
export const isBusinessDate = (value: string): boolean => {
  if (!BUSINESS_DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

/** Instante UTC en que empieza (00:00) ese día en Santiago, con su horario de verano. */
export const startOfBusinessDay = (date: string): Date => {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  const target = Date.UTC(year, month - 1, day);
  let guess = target;
  for (let i = 0; i < 2; i += 1) guess += target - read(new Date(guess)).asUtc;
  return new Date(guess);
};

/** Último milisegundo de ese día en Santiago (fin inclusivo de una vigencia). */
export const endOfBusinessDay = (date: string): Date => {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return new Date(startOfBusinessDay(next.toISOString().slice(0, 10)).getTime() - 1);
};

/** Fecha y hora de Santiago `AAAA-MM-DDTHH:mm` (campo `datetime-local` del panel). */
export const BUSINESS_DATE_TIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** `true` si es una fecha y hora `AAAA-MM-DDTHH:mm` válida. */
export const isBusinessDateTime = (value: string): boolean => {
  if (!BUSINESS_DATE_TIME_PATTERN.test(value)) return false;
  const [date, time] = value.split('T') as [string, string];
  const [hour, minute] = time.split(':').map(Number) as [number, number];
  return isBusinessDate(date) && hour < 24 && minute < 60;
};

/** Instante UTC de una fecha y hora de Santiago, con su horario de verano. */
export const businessDateTimeToInstant = (value: string): Date => {
  const [date, time] = value.split('T') as [string, string];
  const [hour, minute] = time.split(':').map(Number) as [number, number];
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  const target = Date.UTC(year, month - 1, day, hour, minute);
  let guess = target;
  for (let i = 0; i < 2; i += 1) guess += target - read(new Date(guess)).asUtc;
  return new Date(guess);
};

/** Fecha y hora de Santiago de un instante (`2027-01-05T23:59`). */
export const toBusinessDateTime = (instant: Date): string => {
  const local = new Date(read(instant).asUtc);
  return local.toISOString().slice(0, 16);
};
