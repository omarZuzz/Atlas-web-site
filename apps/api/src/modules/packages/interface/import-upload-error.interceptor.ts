import {
  BadRequestException,
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
  PayloadTooLargeException,
} from '@nestjs/common';
import { catchError, type Observable, throwError } from 'rxjs';
import { PACKAGE_IMPORT_MAX_BYTES, formatMegabytes } from '@atlas/shared';
import { PACKAGE_IMPORT_MESSAGES as M } from '../application/package-messages.js';

/**
 * HU-CRU-54 · Traduce los errores de multer (en inglés) al subir el Excel. Va ANTES de
 * `FileInterceptor` en `@UseInterceptors` para envolverlo.
 */
@Injectable()
export class ImportUploadErrorInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      catchError((error: unknown) => {
        if (error instanceof PayloadTooLargeException) {
          return throwError(
            () =>
              new PayloadTooLargeException(M.tooLarge(formatMegabytes(PACKAGE_IMPORT_MAX_BYTES))),
          );
        }
        if (
          error instanceof BadRequestException &&
          /multipart|unexpected field/i.test(error.message)
        ) {
          return throwError(() => new BadRequestException(M.badMultipart));
        }
        return throwError(() => error);
      }),
    );
  }
}
