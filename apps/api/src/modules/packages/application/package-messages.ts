import type { PackageStatus } from '../domain/package-status.js';

/** Nombre de cada estado en pantalla (D-17). */
export const PACKAGE_STATUS_LABELS: Record<PackageStatus, string> = {
  DRAFT: 'Inactivo',
  PENDING_REVIEW: 'Pendiente',
  REJECTED: 'Rechazado',
  PUBLISHED: 'Publicado',
  EXPIRED: 'Vencido',
  TRASHED: 'Papelera',
};

/** Mensajes al usuario del módulo packages (español de Chile). */
export const PACKAGE_MESSAGES = {
  notFound: 'El paquete no existe.',
  sameStatus: (status: PackageStatus) =>
    `El paquete ya está en estado «${PACKAGE_STATUS_LABELS[status]}».`,
  transitionNotAllowed: (from: PackageStatus, to: PackageStatus) =>
    `No se puede pasar un paquete de «${PACKAGE_STATUS_LABELS[from]}» a «${PACKAGE_STATUS_LABELS[to]}».`,
  systemOnly: 'Este cambio de estado lo hace solo el sistema.',
  forbidden: 'No tienes permiso para esta acción.',
  reasonRequired: 'Indica el motivo del cambio.',
  deadlineRequired: 'Falta la fecha límite de venta: es obligatoria para publicar.',
  deadlinePast: 'La fecha límite de venta ya pasó: indica una fecha futura para publicar.',
  conflict: 'El paquete cambió mientras trabajabas en él. Recarga la página e intenta nuevamente.',
} as const;

/** Motivo que se guarda cuando el Sistema vence un paquete (HU-CRU-31 · criterio 5). */
export const SYSTEM_EXPIRED_REASONS = {
  DEADLINE_REACHED: 'Fecha límite cumplida',
  NO_ACTIVE_DEPARTURES: 'Sin salidas activas',
} as const;
