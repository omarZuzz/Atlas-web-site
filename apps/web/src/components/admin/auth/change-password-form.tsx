'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { z } from 'zod';
import {
  ApiRoutes,
  checkPasswordRules,
  PASSWORD_POLICY,
  passwordStrength,
  type PasswordRule,
} from '@atlas/shared';
import { changePasswordCopy as copy } from '@/data/admin-auth-copy';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { AuthField } from './auth-field';
import { EyeIcon, EyeOffIcon } from './password-icons';

type FieldErrors = { newPassword?: string; confirm?: string };

/** Reglas que se muestran como lista; el máximo de largo solo aparece si se supera. */
const LISTED_RULES = [
  'minLength',
  'letter',
  'number',
  'notEmail',
] as const satisfies PasswordRule[];

const rulesFor = (password: string, email: string) =>
  checkPasswordRules(password, { minLength: PASSWORD_POLICY.minLengthInternal, email });

/** Validación de UX en el cliente. La definitiva (incluida la lista de comunes) la hace la API. */
export const validateChangePassword = (
  newPassword: string,
  confirm: string,
  email: string,
): FieldErrors => {
  const errors: FieldErrors = {};
  const rules = rulesFor(newPassword, email);
  if (!newPassword) errors.newPassword = copy.errors.newRequired;
  else if (!rules.maxLength) errors.newPassword = copy.errors.tooLong;
  else if (LISTED_RULES.some((rule) => !rules[rule])) errors.newPassword = copy.errors.rules;
  if (!confirm) errors.confirm = copy.errors.confirmRequired;
  else if (confirm !== newPassword) errors.confirm = copy.errors.mismatch;
  return errors;
};

/** Los 400 traen los mensajes de la política en español: se muestran tal cual. */
export const changePasswordErrorMessage = (error: unknown): string => {
  if (!(error instanceof ApiClientError)) return copy.errors.generic;
  if (error.status === 0) return copy.errors.network;
  if (error.status === 400) return error.userMessage;
  return copy.errors.generic;
};

/**
 * HU-PWD-02 · Cambio obligatorio de la contraseña inicial.
 * Muestra los requisitos y la fortaleza en tiempo real (HU-PWD-04 · criterio 4).
 */
export function ChangePasswordForm({ email, redirectTo }: { email: string; redirectTo: string }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const rules = rulesFor(password, email);
  const strength = passwordStrength(password);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const confirm = String(new FormData(event.currentTarget).get('confirm') ?? '');

    const fieldErrors = validateChangePassword(password, confirm, email);
    setErrors(fieldErrors);
    setFormError(null);
    if (Object.keys(fieldErrors).length > 0) return;

    setSubmitting(true);
    try {
      await apiClient.post(ApiRoutes.adminAuthChangePassword, {
        schema: z.null(),
        json: { newPassword: password },
      });
      router.replace(redirectTo);
      router.refresh();
    } catch (error) {
      // Sesión vencida o cerrada: el login la vuelve a pedir.
      if (error instanceof ApiClientError && error.status === 401) {
        router.replace('/admin/login');
        router.refresh();
        return;
      }
      setFormError(changePasswordErrorMessage(error));
      setSubmitting(false);
    }
  }

  const toggle = (
    <button
      type="button"
      onClick={() => setShowPassword((value) => !value)}
      aria-label={showPassword ? copy.hidePassword : copy.showPassword}
      aria-pressed={showPassword}
      className="flex size-9 items-center justify-center rounded-full hover:bg-navy/5"
    >
      {showPassword ? <EyeIcon /> : <EyeOffIcon />}
    </button>
  );

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
      {formError ? (
        <div
          role="alert"
          className="rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {formError}
        </div>
      ) : null}

      {/* Ayuda a los gestores de contraseñas a asociar la nueva clave a la cuenta. */}
      <input type="email" name="username" value={email} autoComplete="username" readOnly hidden />

      <div className="flex flex-col gap-3">
        <AuthField
          id="new-password"
          name="newPassword"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          label={copy.newLabel}
          placeholder={copy.newPlaceholder}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.newPassword}
          aria-describedby="password-requirements"
          adornment={toggle}
        />

        <StrengthMeter level={strength} active={password.length > 0} />

        <div
          id="password-requirements"
          className="rounded-[var(--radius-field)] bg-navy-50 px-4 py-3"
        >
          <p className="text-xs font-bold text-navy">{copy.requirementsTitle}</p>
          <ul className="mt-2 grid gap-1.5 text-xs sm:grid-cols-2">
            {LISTED_RULES.map((rule) => (
              <li
                key={rule}
                className={`flex items-center gap-2 ${rules[rule] && password ? 'text-navy' : 'text-gray-600'}`}
              >
                <RuleIcon met={rules[rule] && password.length > 0} />
                {copy.requirements[rule]}
                <span className="sr-only">
                  ({rules[rule] && password ? copy.requirementMet : copy.requirementPending})
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <AuthField
        id="confirm"
        name="confirm"
        type={showPassword ? 'text' : 'password'}
        autoComplete="new-password"
        label={copy.confirmLabel}
        placeholder={copy.confirmPlaceholder}
        error={errors.confirm}
      />

      <p className="text-xs text-gray-600">{copy.hint}</p>

      <button
        type="submit"
        disabled={submitting}
        aria-busy={submitting}
        className="optical-center h-13 rounded-[var(--radius-field)] bg-navy text-base font-bold text-white shadow-card transition hover:bg-navy-light disabled:cursor-wait disabled:opacity-70"
      >
        {submitting ? copy.submitting : copy.submit}
      </button>
    </form>
  );
}

const STRENGTH_COLORS = ['bg-danger', 'bg-danger', 'bg-gold', 'bg-online', 'bg-online'] as const;

function StrengthMeter({ level, active }: { level: 0 | 1 | 2 | 3 | 4; active: boolean }) {
  const label = copy.strengthLevels[level];
  return (
    <div className="flex items-center gap-3 px-1">
      <div className="flex flex-1 gap-1" aria-hidden>
        {[0, 1, 2, 3].map((index) => (
          <span
            key={index}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              active && index < Math.max(level, 1) ? STRENGTH_COLORS[level] : 'bg-gray-200'
            }`}
          />
        ))}
      </div>
      <p className="w-24 text-right text-xs text-gray-600" aria-live="polite">
        {active ? (
          <>
            <span className="sr-only">{copy.strengthLabel}: </span>
            {label}
          </>
        ) : null}
      </p>
    </div>
  );
}

function RuleIcon({ met }: { met: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex size-4 shrink-0 items-center justify-center rounded-full ${
        met ? 'bg-navy text-white' : 'border border-gray-400'
      }`}
    >
      {met ? (
        <svg
          viewBox="0 0 12 12"
          className="size-2.5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path d="M2.5 6.2l2.2 2.2 4.8-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : null}
    </span>
  );
}
