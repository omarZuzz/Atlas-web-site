import type { Metadata } from 'next';
import { adminCopy } from '@/data/pages-copy';

export const metadata: Metadata = { title: adminCopy.loginTitle };

/** Placeholder: el envío se conectará con POST /auth/login cuando exista el módulo auth. */
export default function AdminLoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <form className="flex w-full max-w-sm flex-col gap-4 rounded-card bg-white p-8 shadow-soft">
        <h1 className="font-serif text-3xl text-navy">{adminCopy.loginTitle}</h1>
        <p className="text-sm">{adminCopy.loginIntro}</p>
        <label className="flex flex-col gap-1 text-sm font-bold text-navy">
          {adminCopy.emailLabel}
          <input
            type="email"
            name="email"
            autoComplete="username"
            required
            className="rounded-md border border-gray-200 px-3 py-2 font-normal"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-bold text-navy">
          {adminCopy.passwordLabel}
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
            className="rounded-md border border-gray-200 px-3 py-2 font-normal"
          />
        </label>
        {/* TODO(auth): server action / fetch a la API con credentials: 'include'. */}
        <button
          type="submit"
          disabled
          className="optical-center rounded-pill bg-navy py-3 font-bold text-white disabled:opacity-60"
        >
          {adminCopy.submit}
        </button>
        <p className="text-xs text-gray-400">{adminCopy.loginPending}</p>
      </form>
    </main>
  );
}
