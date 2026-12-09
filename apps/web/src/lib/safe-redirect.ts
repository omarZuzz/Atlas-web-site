export const ADMIN_HOME = '/admin';
const LOGIN_PATH = '/admin/login';
/** HU-PWD-02: pantalla de cambio de la contraseña inicial. */
export const CHANGE_PASSWORD_PATH = '/admin/cambiar-contrasena';
/** Cabecera interna que pone el proxy con la ruta pedida, para volver a ella si la sesión venció. */
export const REQUEST_PATH_HEADER = 'x-atlas-path';

/**
 * HU-AUT-02 · criterio 1: tras ingresar, vuelve a la URL pedida solo si es interna del panel.
 * Evita redirecciones abiertas (`//malicioso.com`, `https://…`, `/\malicioso.com`).
 */
export const safeAdminRedirect = (next: string | null | undefined): string => {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) {
    return ADMIN_HOME;
  }
  let url: URL;
  try {
    url = new URL(next, 'http://atlas.local');
  } catch {
    return ADMIN_HOME;
  }
  if (url.origin !== 'http://atlas.local') return ADMIN_HOME;
  const isAdmin = url.pathname === ADMIN_HOME || url.pathname.startsWith(`${ADMIN_HOME}/`);
  if (!isAdmin || url.pathname === LOGIN_PATH || url.pathname === CHANGE_PASSWORD_PATH) {
    return ADMIN_HOME;
  }
  return `${url.pathname}${url.search}${url.hash}`;
};

/** URL del cambio obligatorio de contraseña, recordando adónde ir después. */
export const changePasswordUrl = (next: string): string => {
  const target = safeAdminRedirect(next);
  return target === ADMIN_HOME
    ? CHANGE_PASSWORD_PATH
    : `${CHANGE_PASSWORD_PATH}?next=${encodeURIComponent(target)}`;
};
