import type { PermissionKey } from '@atlas/shared';

/**
 * Pantalla "Usuarios y roles" → permisos del módulo por rol (HU-CRU-51, D-21).
 * TODO(contenido): validar el copy con Atlas.
 */
export const rolesCopy = {
  metaTitle: 'Permisos por rol',
  eyebrow: 'Usuarios y roles',
  title: 'Permisos por rol',
  intro:
    'Elige qué puede hacer cada rol en el panel. Los cambios se aplican en la siguiente acción de cada persona, sin que tenga que volver a iniciar sesión.',
  permissionColumn: 'Permiso',
  lockedBadge: 'Fijo',
  lockedHint:
    'El Administrador siempre tiene todos los permisos, para que nadie pierda el acceso al panel por error.',
  toggleLabel: (permission: string, role: string) => `${permission} para ${role}`,
  pendingChanges: (count: number) =>
    count === 1
      ? 'Tienes 1 rol con cambios sin guardar.'
      : `Tienes ${count} roles con cambios sin guardar.`,
  save: 'Guardar cambios',
  saving: 'Guardando…',
  discard: 'Descartar',
  saved: 'Permisos guardados. Ya están vigentes.',
  errors: {
    forbidden: 'Solo un Administrador puede ver y cambiar los permisos.',
    network: 'No pudimos conectar con el servidor. Revisa tu conexión e intenta nuevamente.',
    generic: 'No pudimos guardar los permisos. Intenta nuevamente.',
    load: 'No pudimos cargar los permisos. Recarga la página para intentarlo de nuevo.',
  },
  groups: [
    { title: 'Catálogos y archivos', keys: ['catalogs.manage'] },
    {
      title: 'Paquetes',
      keys: [
        'packages.view',
        'packages.create',
        'packages.edit',
        'packages.publish',
        'packages.trash',
        'packages.purge',
      ],
    },
    { title: 'Pre-reservas', keys: ['bookings.view', 'bookings.manage'] },
    { title: 'Configuración', keys: ['settings.exchange', 'settings.packages'] },
  ] satisfies { title: string; keys: PermissionKey[] }[],
  permissionLabels: {
    'catalogs.manage': 'Gestionar catálogos y archivos',
    'packages.view': 'Ver paquetes',
    'packages.create': 'Crear y duplicar paquetes',
    'packages.edit': 'Editar paquetes',
    'packages.publish': 'Publicar y desactivar paquetes',
    'packages.trash': 'Enviar a la papelera y restaurar',
    'packages.purge': 'Borrar definitivamente',
    'settings.exchange': 'Configurar el tipo de cambio',
    'settings.packages': 'Configurar vigencia y avisos',
    'bookings.view': 'Ver solicitudes de pre-reserva',
    'bookings.manage': 'Cambiar el estado de las solicitudes',
  } satisfies Record<PermissionKey, string>,
} as const;
