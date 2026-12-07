'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { adminLoginResponseSchema, ApiRoutes } from '@atlas/shared';
import { loginCopy as copy } from '@/data/admin-auth-copy';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { AuthField } from './auth-field';

type FieldErrors = { email?: string; password?: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Validación de UX en el cliente. La validación definitiva la hace la API (RNF-05). */
export const validateLogin = (email: string, password: string): FieldErrors => {
  const errors: FieldErrors = {};
  const normalized = email.trim();
  if (!normalized) errors.email = copy.errors.emailRequired;
  else if (!EMAIL_PATTERN.test(normalized)) errors.email = copy.errors.emailInvalid;
  if (!password) errors.password = copy.errors.passwordRequired;
  return errors;
};

/** Traduce el error de la API a un mensaje para el usuario, sin revelar qué campo falló. */
export const loginErrorMessage = (error: unknown): string => {
  if (!(error instanceof ApiClientError)) return copy.errors.generic;
  if (error.status === 0) return copy.errors.network;
  if (error.status === 401 || error.status === 400) return copy.errors.invalidCredentials;
  if (error.status === 429) return copy.errors.locked;
  return copy.errors.generic;
};

/**
 * Formulario de login del panel (HU-AUT-01).
 * Envío con Enter (criterio 7) y mensaje genérico de error (criterio 2).
 */
export function LoginForm({ redirectTo }: { redirectTo: string }) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? '');
    const password = String(data.get('password') ?? '');

    const fieldErrors = validateLogin(email, password);
    setErrors(fieldErrors);
    setFormError(null);
    if (Object.keys(fieldErrors).length > 0) return;

    setSubmitting(true);
    try {
      await apiClient.post(ApiRoutes.adminAuthLogin, {
        schema: adminLoginResponseSchema,
        json: {
          email: email.trim().toLowerCase(),
          password,
          remember: data.get('remember') === 'on',
        },
      });
      // TODO(HU-PWD-02): si la respuesta trae mustChangePassword, llevar al cambio obligatorio.
      // TODO(HU-2FA-02): manejar la respuesta «requiere 2FA».
      router.replace(redirectTo);
      router.refresh();
    } catch (error) {
      setFormError(loginErrorMessage(error));
      setSubmitting(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
      <p className="text-center text-sm text-gray-600">{copy.intro}</p>

      {formError ? (
        <div
          role="alert"
          className="rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {formError}
        </div>
      ) : null}

      <AuthField
        id="email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        label={copy.emailLabel}
        placeholder={copy.emailPlaceholder}
        error={errors.email}
        adornment={<MailIcon />}
      />

      <AuthField
        id="password"
        name="password"
        type={showPassword ? 'text' : 'password'}
        autoComplete="current-password"
        label={copy.passwordLabel}
        placeholder={copy.passwordPlaceholder}
        error={errors.password}
        adornment={
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? copy.hidePassword : copy.showPassword}
            aria-pressed={showPassword}
            className="flex size-9 items-center justify-center rounded-full hover:bg-navy/5"
          >
            {showPassword ? <EyeIcon /> : <EyeOffIcon />}
          </button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        {/* HU-AUT-05 (Could): la API ignora "Recordarme" para el rol Admin. */}
        <label
          className="flex cursor-pointer items-center gap-2 text-gray-600"
          title={copy.rememberHint}
        >
          <input type="checkbox" name="remember" className="size-4 rounded accent-navy" />
          {copy.remember}
        </label>
        <Link
          href="/admin/recuperar"
          className="font-bold text-gold-deep underline-offset-4 hover:underline"
        >
          {copy.forgot}
        </Link>
      </div>

      <button
        type="submit"
        disabled={submitting}
        aria-busy={submitting}
        className="optical-center mt-1 h-13 rounded-[var(--radius-field)] bg-navy text-base font-bold text-white shadow-card transition hover:bg-navy-light disabled:cursor-wait disabled:opacity-70"
      >
        {submitting ? copy.submitting : copy.submit}
      </button>

      <p className="text-center text-xs text-gray-600">{copy.help}</p>
    </form>
  );
}

function MailIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      aria-hidden
    >
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="M4 7l8 6 8-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      aria-hidden
    >
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      aria-hidden
    >
      <path d="M3 3l18 18" strokeLinecap="round" />
      <path d="M10.6 5.1A9.9 9.9 0 0112 5c6.4 0 10 7 10 7a17 17 0 01-3.2 4.1M6.6 6.6C3.9 8.3 2 12 2 12s3.6 7 10 7a9.6 9.6 0 005.4-1.6" />
      <path d="M9.9 9.9a3 3 0 004.2 4.2" />
    </svg>
  );
}
