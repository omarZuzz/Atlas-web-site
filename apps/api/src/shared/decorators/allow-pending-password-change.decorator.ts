import { SetMetadata } from '@nestjs/common';

export const ALLOW_PENDING_PASSWORD_CHANGE_KEY = 'allowPendingPasswordChange';

/**
 * HU-PWD-02 · criterio 2: un usuario que debe cambiar su contraseña solo puede usar los endpoints
 * marcados con este decorador (ver su sesión y cambiar la contraseña). El resto responde 403.
 */
export const AllowPendingPasswordChange = (): MethodDecorator & ClassDecorator =>
  SetMetadata(ALLOW_PENDING_PASSWORD_CHANGE_KEY, true);
