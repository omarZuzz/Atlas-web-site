'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { z } from 'zod';
import { ApiRoutes } from '@atlas/shared';
import { sessionCopy } from '@/data/admin-auth-copy';
import { apiClient } from '@/lib/api-client';

const VARIANTS = {
  /** Barra lateral oscura del panel. */
  sidebar: {
    button:
      'flex w-full items-center gap-2 rounded-[var(--radius-field)] px-3 py-2 text-left text-sm text-white/80 transition hover:bg-white/10 hover:text-white',
    error: 'px-3 text-xs text-gold-bright',
  },
  /** Enlace sobre fondo blanco (pantallas de acceso). */
  link: {
    button:
      'inline-flex items-center gap-1.5 text-sm font-bold text-gold-deep underline-offset-4 hover:underline',
    error: 'text-xs text-danger',
  },
} as const;

/** HU-AUT-03: invalida la sesión en la API y vuelve al login. */
export function LogoutButton({ variant = 'sidebar' }: { variant?: keyof typeof VARIANTS }) {
  const styles = VARIANTS[variant];
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleLogout() {
    setPending(true);
    setFailed(false);
    try {
      await apiClient.post(ApiRoutes.adminAuthLogout, { schema: z.null() });
      router.replace('/admin/login');
      router.refresh();
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={handleLogout}
        disabled={pending}
        aria-busy={pending}
        className={`${styles.button} disabled:cursor-wait disabled:opacity-60`}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-4"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          aria-hidden
        >
          <path
            d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 17l-5-5 5-5M5 12h11"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {pending ? sessionCopy.loggingOut : sessionCopy.logout}
      </button>
      {failed ? (
        <p role="alert" className={styles.error}>
          {sessionCopy.logoutError}
        </p>
      ) : null}
    </div>
  );
}
