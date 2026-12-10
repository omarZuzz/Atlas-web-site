import { z } from 'zod';
import { RoleName } from '../enums/role.enum.js';
import { PERMISSION_KEYS } from '../policies/permissions.js';

/** Usuario de la sesión del panel tal como lo devuelve la API. */
export const sessionUserSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string(),
  roles: z.array(z.enum(RoleName)),
});

export type SessionUser = z.infer<typeof sessionUserSchema>;

/** POST /admin/auth/login · HU-AUT-01 */
export const adminLoginResponseSchema = z.object({
  status: z.literal('authenticated'),
  user: sessionUserSchema,
  /** HU-PWD-02: la contraseña es la inicial asignada por el Admin y debe cambiarse. */
  mustChangePassword: z.boolean(),
  // TODO(HU-2FA-02): agregar la variante { status: 'two_factor_required' }.
});

export type AdminLoginResponse = z.infer<typeof adminLoginResponseSchema>;

/** GET /admin/auth/me */
export const adminMeResponseSchema = z.object({
  user: sessionUserSchema,
  /** HU-CRU-51: permisos de los roles del usuario, leídos en cada petición. Solo para ocultar acciones. */
  permissions: z.array(z.enum(PERMISSION_KEYS)),
  /** HU-PWD-02: mientras sea verdadero, el panel solo permite cambiar la contraseña. */
  mustChangePassword: z.boolean(),
  session: z.object({
    /** Momento (ISO, UTC) en que la sesión vence si no hay actividad. */
    expiresAt: z.string(),
  }),
});

export type AdminMeResponse = z.infer<typeof adminMeResponseSchema>;
