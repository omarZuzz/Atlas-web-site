/**
 * Almacenamiento de los archivos (HU-CRU-50). Hoy: disco local (`MEDIA_STORAGE_DIR`).
 * Decisión abierta: carpeta de cPanel o S3 / Cloudflare R2 (ver `MEDIA_STORAGE_DRIVER`).
 */
export interface StorageAdapter {
  put(key: string, data: Buffer, contentType: string): Promise<void>;
  /** Contenido del archivo, o null si no existe. */
  read(key: string): Promise<Buffer | null>;
  delete(key: string): Promise<void>;
  /** URL pública con la que se sirve el archivo. */
  url(key: string): string;
}

export const STORAGE_ADAPTER = Symbol('STORAGE_ADAPTER');

/** Lee ancho y alto de una imagen sin binarios nativos (D-11: nada de `sharp`). */
export interface ImageInspector {
  /** null si el contenido no es una imagen válida de ese tipo. */
  dimensions(data: Buffer): { width: number; height: number } | null;
}

export const IMAGE_INSPECTOR = Symbol('IMAGE_INSPECTOR');

/** RNF-CRU-04 · criterio 4 de HU-CRU-50: quita scripts y atributos de eventos de un SVG. */
export interface SvgSanitizer {
  sanitize(svg: string): string;
}

export const SVG_SANITIZER = Symbol('SVG_SANITIZER');

/** Dónde se usa un archivo (HU-CRU-50 · criterio 5). */
export interface MediaUsage {
  /** Texto para el usuario, p. ej. `Naviera «MSC Cruceros» (logo)`. */
  label: string;
}

/**
 * Lo implementa cada módulo dueño de tablas que apuntan a `media_files` (catalogs, packages),
 * consultando solo sus propias tablas. Se registra en `MediaUsageRegistry` al iniciar.
 */
export interface MediaUsageProvider {
  findUsages(mediaId: string): Promise<MediaUsage[]>;
}
