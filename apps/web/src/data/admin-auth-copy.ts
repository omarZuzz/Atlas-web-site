/**
 * Textos de las pantallas de acceso al panel (EP-01, EP-02).
 * TODO(contenido): validar el copy de marca con Atlas.
 */
export const authBrandCopy = {
  logoAlt: 'Atlas Travel',
  eyebrow: 'Panel de gestión',
  title: 'Cada viaje que vendemos empieza aquí',
  subtitle: 'Paquetes, cruceros, reservas y equipo en un solo lugar.',
  badgeTitle: 'Distribuidor Oficial Autorizado',
  badgeHighlight: 'Palace Resort',
  copyright: (year: number) => `© ${year} Atlas Travel · Todos los derechos reservados`,
} as const;

export const loginCopy = {
  metaTitle: 'Iniciar sesión',
  cardEyebrow: 'Panel administrador',
  cardTitle: 'Iniciar sesión',
  intro: 'Ingresa con el correo y la contraseña de tu cuenta del equipo Atlas.',
  emailLabel: 'Correo electrónico',
  emailPlaceholder: 'nombre@atlastravel.cl',
  passwordLabel: 'Contraseña',
  passwordPlaceholder: 'Tu contraseña',
  showPassword: 'Mostrar contraseña',
  hidePassword: 'Ocultar contraseña',
  remember: 'Recordarme',
  rememberHint: 'No disponible para cuentas Admin.',
  submit: 'Iniciar sesión',
  submitting: 'Ingresando…',
  forgot: '¿Olvidaste tu contraseña?',
  help: '¿No tienes acceso? Pídeselo al administrador de tu equipo.',
  errors: {
    emailRequired: 'Ingresa tu correo electrónico.',
    emailInvalid: 'Revisa el formato del correo (ej.: nombre@dominio.cl).',
    passwordRequired: 'Ingresa tu contraseña.',
    // HU-AUT-01 · criterio 2: mensaje genérico, sin indicar qué campo falló.
    invalidCredentials: 'Email o contraseña incorrectos.',
    // HU-AUT-04 · criterio 2
    locked: 'Demasiados intentos. Intenta de nuevo en unos minutos.',
    network: 'No pudimos conectar con el servidor. Revisa tu conexión e intenta nuevamente.',
    generic: 'No pudimos iniciar sesión. Intenta nuevamente en unos minutos.',
  },
} as const;

/** Cierre de sesión y datos del usuario en el panel (HU-AUT-03). */
export const sessionCopy = {
  logout: 'Cerrar sesión',
  loggingOut: 'Cerrando…',
  logoutError: 'No pudimos cerrar la sesión. Intenta nuevamente.',
  roleLabels: { ADMIN: 'Administrador', AGENTE: 'Agente', VENDEDOR: 'Vendedor/a' },
} as const;
