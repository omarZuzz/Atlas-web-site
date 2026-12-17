import { BOOKING_REQUEST_STATUSES, type BookingRequestStatus } from '@atlas/shared';

/** D-93 · Filtros de la bandeja de pre-reservas en la URL: `?estado=&buscar=&pagina=`. */
export type BookingTab = BookingRequestStatus | 'ALL';

export const BOOKING_TABS: readonly BookingTab[] = ['ALL', ...BOOKING_REQUEST_STATUSES];

const TAB_PARAMS: Record<BookingTab, string> = {
  ALL: 'todas',
  NEW: 'nuevas',
  CONTACTED: 'contactadas',
  CLOSED: 'cerradas',
  DISCARDED: 'descartadas',
};

/** Valor de `?estado=` de una pestaña. */
export const bookingTabParam = (tab: BookingTab): string => TAB_PARAMS[tab];

export interface BookingListQuery {
  tab: BookingTab;
  search: string;
  page: number;
}

export type BookingListSearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? '';

export const parseBookingListQuery = (params: BookingListSearchParams): BookingListQuery => {
  const tabParam = first(params.estado);
  const tab = BOOKING_TABS.find((item) => TAB_PARAMS[item] === tabParam) ?? 'ALL';
  const page = Number.parseInt(first(params.pagina), 10);
  return {
    tab,
    search: first(params.buscar).trim().slice(0, 100),
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
};

export const bookingListHref = (base: string, query: BookingListQuery): string => {
  const params = new URLSearchParams();
  if (query.tab !== 'ALL') params.set('estado', TAB_PARAMS[query.tab]);
  if (query.search) params.set('buscar', query.search);
  if (query.page > 1) params.set('pagina', String(query.page));
  const text = params.toString();
  return text ? `${base}?${text}` : base;
};

export const toBookingListApiQuery = (query: BookingListQuery, pageSize: number): string => {
  const params = new URLSearchParams({ page: String(query.page), pageSize: String(pageSize) });
  if (query.tab !== 'ALL') params.set('status', query.tab);
  if (query.search) params.set('search', query.search);
  return `?${params.toString()}`;
};

/** Enlace de WhatsApp con solo los dígitos del número (con código de país si lo trae). */
export const whatsappHref = (phone: string): string | null => {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 8 ? `https://wa.me/${digits}` : null;
};
