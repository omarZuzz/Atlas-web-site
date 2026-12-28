import { PermissionKey } from '@atlas/shared';

/** Valores de `packages.status` (la base conserva los 6; D-17 usa 4). */
export const PackageStatus = {
  DRAFT: 'DRAFT',
  PENDING_REVIEW: 'PENDING_REVIEW',
  REJECTED: 'REJECTED',
  PUBLISHED: 'PUBLISHED',
  EXPIRED: 'EXPIRED',
  TRASHED: 'TRASHED',
} as const;

export type PackageStatus = (typeof PackageStatus)[keyof typeof PackageStatus];

/** Estado que ve el usuario (D-17): Publicado, Inactivo (DRAFT o EXPIRED) o Papelera. */
export type PackageVisibleStatus = 'PUBLISHED' | 'INACTIVE' | 'TRASHED';

export const toVisibleStatus = (status: PackageStatus): PackageVisibleStatus => {
  if (status === PackageStatus.PUBLISHED) return 'PUBLISHED';
  if (status === PackageStatus.TRASHED) return 'TRASHED';
  return 'INACTIVE';
};

export type PackageExpiredReason = 'DEADLINE_REACHED' | 'NO_ACTIVE_DEPARTURES';

export interface StatusTransitionRule {
  from: PackageStatus;
  to: PackageStatus;
  /** Permiso que necesita una persona; null = solo el Sistema (tarea programada). */
  permission: PermissionKey | null;
  /** Una persona debe indicar el motivo (HU-CRU-27). */
  requiresReason: boolean;
}

const rule = (
  from: PackageStatus,
  to: PackageStatus,
  permission: PermissionKey | null,
  requiresReason = false,
): StatusTransitionRule => ({ from, to, permission, requiresReason });

/**
 * Transiciones permitidas (D-22). Todo cambio de estado pasa por TransitionPackageStatusUseCase.
 * - Publicar un Inactivo o reactivar un Vencido: packages.publish.
 * - Desactivar un Publicado (pasa a Inactivo, con motivo): packages.publish.
 * - Vencer: solo el Sistema, al cumplirse la fecha límite o quedar sin salidas (HU-CRU-31).
 * - Papelera y restaurar (vuelve a Inactivo): packages.trash (D-18).
 */
export const PACKAGE_STATUS_TRANSITIONS: readonly StatusTransitionRule[] = [
  rule(PackageStatus.DRAFT, PackageStatus.PUBLISHED, PermissionKey.PACKAGES_PUBLISH),
  rule(PackageStatus.EXPIRED, PackageStatus.PUBLISHED, PermissionKey.PACKAGES_PUBLISH),
  rule(PackageStatus.PUBLISHED, PackageStatus.DRAFT, PermissionKey.PACKAGES_PUBLISH, true),
  rule(PackageStatus.PUBLISHED, PackageStatus.EXPIRED, null),
  rule(PackageStatus.DRAFT, PackageStatus.TRASHED, PermissionKey.PACKAGES_TRASH),
  rule(PackageStatus.PUBLISHED, PackageStatus.TRASHED, PermissionKey.PACKAGES_TRASH),
  rule(PackageStatus.EXPIRED, PackageStatus.TRASHED, PermissionKey.PACKAGES_TRASH),
  rule(PackageStatus.TRASHED, PackageStatus.DRAFT, PermissionKey.PACKAGES_TRASH),
];

export const findTransition = (
  from: PackageStatus,
  to: PackageStatus,
): StatusTransitionRule | undefined =>
  PACKAGE_STATUS_TRANSITIONS.find((item) => item.from === from && item.to === to);

/** Quién hace el cambio: una persona con sus permisos vigentes, o el Sistema. */
export type StatusActor =
  { type: 'USER'; userId: string; permissions: readonly PermissionKey[] } | { type: 'SYSTEM' };
