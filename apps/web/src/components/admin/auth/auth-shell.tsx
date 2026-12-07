import Image from 'next/image';
import type { ReactNode } from 'react';
import { authBrandCopy } from '@/data/admin-auth-copy';

/**
 * Estructura de las pantallas de acceso al panel (login, recuperar y cambiar contraseña).
 * Escritorio: panel de marca navy a la izquierda + tarjeta a la derecha.
 * Móvil: cabecera navy compacta con el logo y la tarjeta a ancho completo.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  const year = new Date().getFullYear();

  return (
    <div className="flex min-h-dvh flex-col bg-navy-50 lg:flex-row">
      {/* ── Panel de marca (escritorio) ───────────────────────── */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-navy via-navy to-navy-deep text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-1/2 lg:flex-col lg:rounded-r-[var(--radius-panel)] lg:px-14 lg:py-10 xl:px-20">
        {/* Halo dorado decorativo */}
        <div
          aria-hidden
          className="pointer-events-none absolute -right-40 top-1/3 size-[520px] rounded-full bg-gold/20 blur-3xl"
        />

        <div className="relative">
          <Image
            src="/brand/logo-atlas-horizontal.svg"
            alt={authBrandCopy.logoAlt}
            width={307}
            height={40}
            priority
            className="h-8 w-auto"
          />
          <p className="mt-8 text-xs font-bold uppercase tracking-[0.3em] text-gold-bright">
            {authBrandCopy.eyebrow}
          </p>
          <h2 className="mt-3 max-w-xl font-serif text-4xl leading-tight xl:text-[44px]">
            {authBrandCopy.title}
          </h2>
          <p className="mt-4 max-w-sm text-white/70">{authBrandCopy.subtitle}</p>
        </div>

        {/* Composición: foto en arco + arcos dorados (equivalente al visual de la referencia) */}
        <div className="relative flex min-h-0 flex-1 items-center justify-center py-8">
          <div className="relative aspect-[3/4] h-full max-h-[480px]">
            <div
              aria-hidden
              className="absolute -inset-4 translate-x-6 rounded-t-full border-2 border-gold/60"
            />
            <div
              aria-hidden
              className="absolute -bottom-5 -left-7 size-24 rounded-tr-[48px] bg-gold-bright/90"
            />
            <div className="relative h-full overflow-hidden rounded-t-full shadow-panel">
              <Image
                src="/brand/login-crucero.webp"
                alt=""
                fill
                priority
                sizes="360px"
                className="object-cover"
              />
              <div
                aria-hidden
                className="absolute inset-0 bg-gradient-to-t from-navy/50 to-transparent"
              />
            </div>
            <div className="absolute -right-6 bottom-10 flex items-center gap-3 rounded-2xl bg-white/95 px-4 py-3 text-navy shadow-panel xl:-right-10">
              <span className="flex size-9 items-center justify-center rounded-full bg-navy text-gold-bright">
                <CheckIcon />
              </span>
              <span className="text-xs leading-tight">
                {authBrandCopy.badgeTitle}
                <strong className="block text-sm text-navy">{authBrandCopy.badgeHighlight}</strong>
              </span>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-white/60">{authBrandCopy.copyright(year)}</p>
      </aside>

      {/* ── Cabecera móvil ─────────────────────────────────────── */}
      <header className="flex items-center justify-center bg-navy px-6 pb-16 pt-9 lg:hidden">
        <Image
          src="/brand/logo-atlas-horizontal.svg"
          alt={authBrandCopy.logoAlt}
          width={307}
          height={40}
          priority
          className="h-7 w-auto"
        />
      </header>

      {/* ── Contenido (tarjeta) ───────────────────────────────── */}
      <main className="-mt-10 flex flex-1 items-start justify-center px-4 pb-10 lg:mt-0 lg:items-center lg:px-10 lg:py-12">
        {children}
      </main>

      <p className="pb-6 text-center text-xs text-gray-600 lg:hidden">
        {authBrandCopy.copyright(year)}
      </p>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      aria-hidden
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
