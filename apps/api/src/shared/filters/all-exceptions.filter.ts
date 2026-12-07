import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import type { ApiError } from '@atlas/shared';
import type { Env } from '../../config/env.schema.js';

const GENERIC_MESSAGE = 'Ocurrió un error inesperado. Intenta nuevamente.';

/**
 * Filtro global: toda respuesta de error tiene la forma `ApiError` de @atlas/shared.
 * Los errores no controlados (500) nunca exponen mensajes internos ni trazas en producción.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly config: ConfigService<Env, true>) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const isProduction = this.config.get('NODE_ENV', { infer: true }) === 'production';

    const statusCode =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    let message: string | string[] = GENERIC_MESSAGE;
    let error = 'Internal Server Error';

    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (typeof body === 'object' && body !== null) {
        const { message: bodyMessage, error: bodyError } = body as {
          message?: string | string[];
          error?: string;
        };
        message = bodyMessage ?? exception.message;
        error = bodyError ?? exception.name;
      }
      if (statusCode >= 500 && isProduction) {
        message = GENERIC_MESSAGE;
      }
    } else if (!isProduction && exception instanceof Error) {
      message = exception.message;
    }

    if (statusCode >= 500) {
      this.logger.error(
        { err: exception, path: request.url },
        exception instanceof Error ? exception.message : 'Excepción no controlada',
      );
    }

    const payload: ApiError = {
      statusCode,
      error: statusCode >= 500 ? 'Internal Server Error' : error,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    response.status(statusCode).json(payload);
  }
}
