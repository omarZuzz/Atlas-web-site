import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthCard } from '@/components/admin/auth/auth-card';
import { AuthShell } from '@/components/admin/auth/auth-shell';
import { ChangePasswordForm } from '@/components/admin/auth/change-password-form';
import { LogoutButton } from '@/components/admin/logout-button';
import { changePasswordCopy } from '@/data/admin-auth-copy';
import { getAdminSession } from '@/lib/admin-session';
import { safeAdminRedirect } from '@/lib/safe-redirect';

export const metadata: Metadata = { title: changePasswordCopy.metaTitle };

type ChangePasswordPageProps = { searchParams: Promise<{ next?: string | string[] }> };

/**
 * /admin/cambiar-contrasena · HU-PWD-02.
 * Fuera del layout del panel: mientras la contraseña inicial no se cambie, esta es la única
 * pantalla disponible (la API también bloquea el resto de los endpoints).
 */
export default async function ChangePasswordPage({ searchParams }: ChangePasswordPageProps) {
  const { next } = await searchParams;
  const redirectTo = safeAdminRedirect(Array.isArray(next) ? next[0] : next);

  const session = await getAdminSession();
  if (!session) redirect('/admin/login');
  // TODO(HU-PWD-03): el cambio voluntario vivirá en «Mi perfil»; aquí solo el obligatorio.
  if (!session.mustChangePassword) redirect(redirectTo);

  return (
    <AuthShell>
      <AuthCard eyebrow={changePasswordCopy.cardEyebrow} title={changePasswordCopy.cardTitle}>
        <p className="mb-5 text-center text-sm text-gray-600">
          {changePasswordCopy.intro(session.user.name)}
        </p>
        <ChangePasswordForm email={session.user.email} redirectTo={redirectTo} />
        <div className="mt-6 flex items-center justify-center gap-2 text-sm text-gray-600">
          {changePasswordCopy.logoutPrompt}
          <LogoutButton variant="link" />
        </div>
      </AuthCard>
    </AuthShell>
  );
}
