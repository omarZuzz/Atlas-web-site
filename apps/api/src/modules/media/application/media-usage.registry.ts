import { Injectable } from '@nestjs/common';
import type { MediaUsage, MediaUsageProvider } from '../domain/media-ports.js';

/**
 * Servicio público del módulo media (HU-CRU-50 · criterio 5). Los módulos dueños de tablas que
 * apuntan a `media_files` registran aquí su proveedor al iniciar; así `media` sabe dónde se usa
 * un archivo sin consultar tablas ajenas ni depender de esos módulos.
 */
@Injectable()
export class MediaUsageRegistry {
  private readonly providers: MediaUsageProvider[] = [];

  register(provider: MediaUsageProvider): void {
    this.providers.push(provider);
  }

  async findUsages(mediaId: string): Promise<MediaUsage[]> {
    const results = await Promise.all(this.providers.map((p) => p.findUsages(mediaId)));
    return results.flat();
  }
}
