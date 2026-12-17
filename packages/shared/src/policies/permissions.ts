import { RoleName } from '../enums/role.enum.js';

/**
 * Permisos del módulo de cruceros (HU-CRU-51, D-19). Formato `recurso.accion`.
 * La API los exige con @RequirePermission() y la web los usa solo para ocultar acciones.
 */
export const PermissionKey = {
  CATALOGS_MANAGE: 'catalogs.manage',
  PACKAGES_VIEW: 'packages.view',
  PACKAGES_CREATE: 'packages.create',
  PACKAGES_EDIT: 'packages.edit',
  PACKAGES_PUBLISH: 'packages.publish',
  PACKAGES_TRASH: 'packages.trash',
  PACKAGES_PURGE: 'packages.purge',
  SETTINGS_EXCHANGE: 'settings.exchange',
  SETTINGS_PACKAGES: 'settings.packages',
  BOOKINGS_VIEW: 'bookings.view',
  BOOKINGS_MANAGE: 'bookings.manage',
} as const;

export type PermissionKey = (typeof PermissionKey)[keyof typeof PermissionKey];

export const PERMISSION_KEYS = Object.values(PermissionKey) as [PermissionKey, ...PermissionKey[]];

/** Descripción guardada en `permissions.description` (la carga el seed). */
export const PERMISSION_DESCRIPTIONS: Record<PermissionKey, string> = {
  'catalogs.manage':
    'Gestionar catálogos: navieras, barcos, puertos, aerolíneas, hoteles, ítems, plantillas y archivos',
  'packages.view': 'Ver paquetes en el administrador',
  'packages.create': 'Crear paquetes y duplicarlos',
  'packages.edit': 'Editar paquetes',
  'packages.publish': 'Publicar y desactivar paquetes, y reactivar los vencidos',
  'packages.trash': 'Enviar a la papelera y restaurar paquetes',
  'packages.purge': 'Borrar definitivamente y vaciar la papelera',
  'settings.exchange': 'Configurar el tipo de cambio USD → CLP',
  'settings.packages': 'Configurar reglas de vigencia y avisos de paquetes',
  'bookings.view': 'Ver las solicitudes de pre-reserva del sitio',
  'bookings.manage': 'Cambiar el estado de las solicitudes de pre-reserva',
};

/** Asignación inicial por rol (HU-CRU-51 con D-19). El seed la aplica a roles sin permisos. */
export const DEFAULT_ROLE_PERMISSIONS: Record<RoleName, readonly PermissionKey[]> = {
  ADMIN: PERMISSION_KEYS,
  AGENTE: [
    PermissionKey.PACKAGES_VIEW,
    PermissionKey.PACKAGES_CREATE,
    PermissionKey.PACKAGES_EDIT,
    PermissionKey.BOOKINGS_VIEW,
    PermissionKey.BOOKINGS_MANAGE,
  ],
  // P-01: el resto de los permisos del vendedor se definirán más adelante (D-93: pre-reservas).
  VENDEDOR: [PermissionKey.BOOKINGS_VIEW, PermissionKey.BOOKINGS_MANAGE],
};

/**
 * Roles con permisos fijos (D-21): el Administrador siempre tiene todos, para que nadie
 * pierda el acceso al panel por error.
 */
export const LOCKED_PERMISSION_ROLES: readonly RoleName[] = [RoleName.ADMIN];

export const isPermissionKey = (value: string): value is PermissionKey =>
  (PERMISSION_KEYS as readonly string[]).includes(value);

/** Verdadero si `granted` contiene al menos una de las claves exigidas (igual que @Roles()). */
export const hasAnyPermission = (
  granted: readonly string[],
  required: readonly PermissionKey[],
): boolean => required.length === 0 || required.some((key) => granted.includes(key));
