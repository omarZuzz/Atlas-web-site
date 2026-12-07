import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIES } from '@atlas/shared';

const LOGIN_PATH = '/admin/login';

/**
 * Proxy (antes "middleware" en Next.js ≤15). Protege /admin/* (excepto /admin/login): sin cookie de sesión redirige al login.
 * Es solo una barrera de UX: el permiso real lo valida SIEMPRE la API en cada petición.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === LOGIN_PATH || pathname.startsWith(`${LOGIN_PATH}/`)) {
    return NextResponse.next();
  }

  const hasSession =
    request.cookies.has(SESSION_COOKIES.access) || request.cookies.has(SESSION_COOKIES.refresh);
  if (hasSession) {
    return NextResponse.next();
  }

  const loginUrl = new URL(LOGIN_PATH, request.url);
  loginUrl.searchParams.set('next', `${pathname}${search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ['/admin', '/admin/:path*'],
};
