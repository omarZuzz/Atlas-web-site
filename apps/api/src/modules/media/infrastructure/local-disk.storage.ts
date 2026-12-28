import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../../config/env.schema.js';
import type { StorageAdapter } from '../domain/media-ports.js';

/** Solo las llaves que genera la subida: `media/AAAA/MM/<uuid>.<ext>`. */
export const STORAGE_KEY_PATTERN =
  /^media\/\d{4}\/\d{2}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|svg|pdf)$/;

/**
 * Almacenamiento en disco (`MEDIA_STORAGE_DIR`, fuera de la carpeta pública). En cPanel conviene
 * una carpeta fuera de `public_html` que sobreviva a los despliegues. Los archivos se sirven por
 * `GET /<API_PREFIX>/media/files/...`, o desde `MEDIA_PUBLIC_URL` si se publica la carpeta con un CDN.
 */
@Injectable()
export class LocalDiskStorage implements StorageAdapter {
  private readonly root: string;
  private readonly publicBase: string;

  constructor(config: ConfigService<Env, true>) {
    this.root = path.resolve(config.get('MEDIA_STORAGE_DIR', { infer: true }));
    const publicUrl = config.get('MEDIA_PUBLIC_URL', { infer: true });
    this.publicBase = publicUrl
      ? publicUrl.replace(/\/+$/, '')
      : `/${config.get('API_PREFIX', { infer: true })}/media/files`;
  }

  async put(key: string, data: Buffer): Promise<void> {
    const file = this.resolve(key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, data, { flag: 'wx' });
  }

  async read(key: string): Promise<Buffer | null> {
    try {
      return await readFile(this.resolve(key));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw error;
    }
  }

  async delete(key: string): Promise<void> {
    await rm(this.resolve(key), { force: true });
  }

  url(key: string): string {
    return `${this.publicBase}/${key.replace(/^media\//, '')}`;
  }

  /** Rechaza cualquier llave que no sea de las generadas (sin `..`, rutas absolutas ni otros tipos). */
  private resolve(key: string): string {
    if (!STORAGE_KEY_PATTERN.test(key)) throw new Error(`Llave de almacenamiento inválida: ${key}`);
    const file = path.resolve(this.root, key);
    if (!file.startsWith(this.root + path.sep)) throw new Error('Ruta fuera del almacenamiento');
    return file;
  }
}
