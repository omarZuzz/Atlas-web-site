import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIES } from '@atlas/shared';
import { REQUEST_PATH_HEADER } from '@/lib/safe-redirect';

const LOGIN_PATH = '/admin/login';
/** Rutas de /admin accesibles sin sesión (login y recuperación de contraseña, EP-01/EP-02). */
const PUBLIC_ADMIN_PATHS = [LOGIN_PATH, '/admin/recuperar', '/admin/restablecer'];

/**
 * Proxy (antes "middleware" en Next.js ≤15). Protege /admin/*: sin cookie de sesión redirige al login
 * recordando la URL pedida. Es solo una barrera de UX: la sesión la valida SIEMPRE la API.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (PUBLIC_ADMIN_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
    return NextResponse.next();
  }

  if (request.cookies.has(SESSION_COOKIES.admin)) {
    const headers = new Headers(request.headers);
    headers.set(REQUEST_PATH_HEADER, `${pathname}${search}`);
    return NextResponse.next({ request: { headers } });
  }

  const loginUrl = new URL(LOGIN_PATH, request.url);
  loginUrl.searchParams.set('next', `${pathname}${search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ['/admin', '/admin/:path*'],
};
