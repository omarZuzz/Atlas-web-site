import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../../config/env.schema.js';
import type { WebRevalidator } from '../domain/web-revalidator.js';

const TIMEOUT_MS = 5000;

/**
 * Llama a `POST WEB_REVALIDATE_URL` de la web (apps/web `/_internal/revalidate`) con el tag
 * `package:<slug>` y la ruta de la ficha. Nunca lanza: un fallo queda en el log (D-12).
 */
@Injectable()
export class HttpWebRevalidator implements WebRevalidator {
  private readonly logger = new Logger(HttpWebRevalidator.name);

  constructor(private readonly config: ConfigService<Env, true>) {}

  async revalidatePackage(slug: string): Promise<void> {
    try {
      const response = await fetch(this.config.get('WEB_REVALIDATE_URL', { infer: true }), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-revalidate-secret': this.config.get('REVALIDATE_SECRET', { infer: true }),
        },
        body: JSON.stringify({ tag: `package:${slug}`, path: `/cruceros/${slug}` }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) {
        this.logger.warn(`La web respondió ${response.status} al revalidar el paquete ${slug}`);
      }
    } catch (error) {
      this.logger.warn(
        `No se pudo revalidar el paquete ${slug} en la web: ${(error as Error).message}`,
      );
    }
  }
}
