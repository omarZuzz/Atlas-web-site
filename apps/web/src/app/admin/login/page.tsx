import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthCard } from '@/components/admin/auth/auth-card';
import { AuthShell } from '@/components/admin/auth/auth-shell';
import { LoginForm } from '@/components/admin/auth/login-form';
import { loginCopy } from '@/data/admin-auth-copy';
import { getAdminSession } from '@/lib/admin-session';
import { safeAdminRedirect } from '@/lib/safe-redirect';

export const metadata: Metadata = { title: loginCopy.metaTitle };

type LoginPageProps = { searchParams: Promise<{ next?: string | string[] }> };

/** /admin/login · HU-AUT-01 */
export default async function AdminLoginPage({ searchParams }: LoginPageProps) {
  const { next } = await searchParams;
  const redirectTo = safeAdminRedirect(Array.isArray(next) ? next[0] : next);

  // HU-AUT-02 · criterio 2: con sesión válida, el login lleva directo al panel.
  if (await getAdminSession()) redirect(redirectTo);

  return (
    <AuthShell>
      <AuthCard eyebrow={loginCopy.cardEyebrow} title={loginCopy.cardTitle}>
        <LoginForm redirectTo={redirectTo} />
      </AuthCard>
    </AuthShell>
  );
}
