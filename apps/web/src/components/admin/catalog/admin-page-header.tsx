import Link from 'next/link';
import type { ReactNode } from 'react';

/** Encabezado de las pantallas del panel, con una acción opcional a la derecha. */
export function AdminPageHeader({
  eyebrow,
  title,
  intro,
  action,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex max-w-3xl flex-col gap-2">
        <p className="text-xs font-bold uppercase tracking-wide text-gold-deep">{eyebrow}</p>
        <h1 className="font-serif text-4xl text-navy">{title}</h1>
        {intro ? <p className="text-gray-600">{intro}</p> : null}
      </div>
      {action}
    </header>
  );
}

/** Botón principal con forma de enlace (p. ej. "Nueva región"). */
export function AdminLinkButton({
  href,
  children,
  variant = 'primary',
}: {
  href: string;
  children: ReactNode;
  variant?: 'primary' | 'secondary';
}) {
  return (
    <Link
      href={href}
      className={
        variant === 'primary'
          ? 'rounded-[var(--radius-field)] bg-navy px-5 py-2 text-sm font-bold text-white transition hover:bg-navy-light'
          : 'rounded-[var(--radius-field)] border border-navy px-5 py-2 text-sm font-bold text-navy transition hover:bg-navy-50'
      }
    >
      {children}
    </Link>
  );
}

/** Aviso de error de carga de una pantalla. */
export function AdminAlert({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="rounded-card bg-white p-6 text-navy shadow-card">
      {children}
    </div>
  );
}
