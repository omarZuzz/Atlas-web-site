import {
  BadRequestException,
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
  PayloadTooLargeException,
} from '@nestjs/common';
import { catchError, type Observable, throwError } from 'rxjs';
import { formatMegabytes, MEDIA_MAX_UPLOAD_BYTES } from '@atlas/shared';

export const UPLOAD_MESSAGES = {
  tooLarge: `El archivo supera el máximo permitido de ${formatMegabytes(MEDIA_MAX_UPLOAD_BYTES)}.`,
  missingFile: 'Adjunta un archivo en el campo «file».',
  badMultipart: 'No pudimos leer el archivo enviado. Intenta subirlo de nuevo.',
} as const;

/**
 * Traduce los errores de multer (en inglés) a mensajes para el usuario. Debe ir ANTES de
 * `FileInterceptor` en `@UseInterceptors` para envolverlo.
 */
@Injectable()
export class UploadErrorInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      catchError((error: unknown) => {
        if (error instanceof PayloadTooLargeException) {
          return throwError(() => new PayloadTooLargeException(UPLOAD_MESSAGES.tooLarge));
        }
        if (error instanceof BadRequestException && /multipart|field|file/i.test(error.message)) {
          return throwError(() => new BadRequestException(UPLOAD_MESSAGES.badMultipart));
        }
        return throwError(() => error);
      }),
    );
  }
}
