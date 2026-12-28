import type { NotificationTypeName } from '@atlas/shared';

/** HU-CRU-53 · Textos de la campana y la bandeja de avisos. */
export const notificationCopy = {
  metaTitle: 'Avisos · Atlas Travel',
  eyebrow: 'Panel',
  title: 'Avisos',
  intro: 'Lo que requiere tu atención. Al abrir un aviso queda marcado como leído.',
  bell: 'Avisos',
  bellLabel: (unread: number) =>
    unread === 0 ? 'Avisos: ninguno sin leer' : `Avisos: ${unread} sin leer`,
  empty: 'No tienes avisos.',
  unread: 'Nuevo',
  open: 'Abrir',
  opening: 'Abriendo…',
  openLabel: (title: string) => `Abrir el aviso «${title}»`,
  previous: 'Anteriores',
  next: 'Más recientes',
  types: {
    PACKAGE_EXPIRING: 'Paquete por vencer',
    PACKAGE_EXPIRED: 'Paquete vencido',
    PACKAGE_SUBMITTED: 'Paquete enviado',
    PACKAGE_APPROVED: 'Paquete aprobado',
    PACKAGE_REJECTED: 'Paquete rechazado',
    FX_STALE: 'Tipo de cambio desactualizado',
  } satisfies Record<NotificationTypeName, string>,
} as const;
