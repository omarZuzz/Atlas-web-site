import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CacheTags } from '@atlas/shared';
import type { Env } from '../../config/env.schema.js';
import type { WebRevalidator } from './web-revalidator.js';

const TIMEOUT_MS = 5000;

/**
 * Llama a `POST WEB_REVALIDATE_URL` de la web (apps/web `/_internal/revalidate`) con un tag y,
 * si corresponde, una ruta. Nunca lanza: un fallo queda en el log (D-12).
 */
@Injectable()
export class HttpWebRevalidator implements WebRevalidator {
  private readonly logger = new Logger(HttpWebRevalidator.name);

  constructor(private readonly config: ConfigService<Env, true>) {}

  /** La ficha y los listados públicos (inicio, buscador y filtros, D-77). */
  async revalidatePackage(slug: string): Promise<void> {
    await this.send(
      { tag: CacheTags.package(slug), path: `/cruceros/${slug}` },
      `el paquete ${slug}`,
    );
    await this.send({ tag: CacheTags.packages }, 'los listados de paquetes');
  }

  revalidateExchangeRate(): Promise<void> {
    return this.send({ tag: CacheTags.exchangeRate }, 'el tipo de cambio');
  }

  private async send(body: { tag: string; path?: string }, what: string): Promise<void> {
    try {
      const response = await fetch(this.config.get('WEB_REVALIDATE_URL', { infer: true }), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-revalidate-secret': this.config.get('REVALIDATE_SECRET', { infer: true }),
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) {
        this.logger.warn(`La web respondió ${response.status} al revalidar ${what}`);
      }
    } catch (error) {
      this.logger.warn(`No se pudo revalidar ${what} en la web: ${(error as Error).message}`);
    }
  }
}
