import type { ReactNode } from 'react';

/**
 * Tarjeta de las pantallas de acceso: banda navy superior con el título
 * (como la pestaña de la referencia) y cuerpo blanco redondeado que la monta.
 */
export function AuthCard({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby="auth-card-title"
      className="w-full max-w-[460px] overflow-hidden rounded-[var(--radius-panel)] bg-navy shadow-panel"
    >
      <header className="px-8 pb-12 pt-7 text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-gold-bright">
          {eyebrow}
        </p>
        <h1
          id="auth-card-title"
          className="mt-2 text-xl font-bold uppercase tracking-[0.12em] text-white"
        >
          {title}
        </h1>
        <span aria-hidden className="mx-auto mt-3 block h-0.5 w-10 rounded-full bg-gold-bright" />
      </header>
      <div className="-mt-6 rounded-[var(--radius-panel)] bg-white px-6 pb-8 pt-9 sm:px-10">
        {children}
      </div>
    </section>
  );
}
