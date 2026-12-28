import { randomUUID } from 'node:crypto';
import { Inject, Injectable, Logger, UnprocessableEntityException } from '@nestjs/common';
import { MEDIA_TYPE_INFO, MediaMimeType, type MediaProfile } from '@atlas/shared';
import { AuditService } from '../../audit/application/audit.service.js';
import { detectContentType } from '../domain/detect-content-type.js';
import { MEDIA_REPOSITORY, type MediaFile, type MediaRepository } from '../domain/media-file.js';
import {
  IMAGE_INSPECTOR,
  STORAGE_ADAPTER,
  SVG_SANITIZER,
  type ImageInspector,
  type StorageAdapter,
  type SvgSanitizer,
} from '../domain/media-ports.js';
import { checkDimensions, checkFile, MEDIA_RULE_MESSAGES } from '../domain/media-rules.js';

export interface UploadMediaCommand {
  profile: MediaProfile;
  data: Buffer;
  originalName: string | null;
  altText: string | null;
  uploadedById: string;
  ip: string | null;
  userAgent: string | null;
}

/** `media/2026/12/<uuid>.webp`: única, sin datos del usuario y fácil de validar al servirla. */
const storageKeyFor = (type: MediaMimeType, now: Date): string => {
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `media/${now.getUTCFullYear()}/${month}/${randomUUID()}.${MEDIA_TYPE_INFO[type].extension}`;
};

const isControl = (char: string): boolean => {
  const code = char.charCodeAt(0);
  return code < 0x20 || code === 0x7f;
};

/** Nombre original sin caracteres de control, para mostrarlo y buscarlo. */
const cleanName = (name: string | null): string | null =>
  [...(name ?? '')]
    .filter((char) => !isControl(char))
    .join('')
    .trim()
    .slice(0, 255) || null;

/**
 * HU-CRU-50 · criterios 1 a 4: valida el archivo contra el perfil de uso (tamaño, tipo real por
 * contenido, extensión, dimensiones), sanea los SVG, lo guarda en el almacenamiento y lo registra
 * en `media_files`. No convierte a WEBP (P-04).
 */
@Injectable()
export class UploadMediaUseCase {
  private readonly logger = new Logger(UploadMediaUseCase.name);

  constructor(
    @Inject(MEDIA_REPOSITORY) private readonly repository: MediaRepository,
    @Inject(STORAGE_ADAPTER) private readonly storage: StorageAdapter,
    @Inject(IMAGE_INSPECTOR) private readonly images: ImageInspector,
    @Inject(SVG_SANITIZER) private readonly svg: SvgSanitizer,
    private readonly audit: AuditService,
  ) {}

  async execute(command: UploadMediaCommand, now: Date = new Date()): Promise<MediaFile> {
    const detected = detectContentType(command.data);
    const originalName = cleanName(command.originalName);
    const fileError = checkFile(command.profile, {
      sizeBytes: command.data.length,
      detected,
      originalName,
    });
    if (fileError || !detected) {
      throw new UnprocessableEntityException(fileError ?? MEDIA_RULE_MESSAGES.unknownType);
    }

    let data = command.data;
    if (detected === MediaMimeType.SVG) {
      const clean = this.svg.sanitize(data.toString('utf8'));
      if (!/<svg[\s>]/i.test(clean))
        throw new UnprocessableEntityException(MEDIA_RULE_MESSAGES.emptySvg);
      data = Buffer.from(clean, 'utf8');
    }

    let dimensions: { width: number; height: number } | null = null;
    if (detected !== MediaMimeType.PDF) {
      dimensions = this.images.dimensions(data);
      // Un SVG sin width/height ni viewBox es válido: solo se exige leer las de los mapas de bits.
      if (!dimensions && detected !== MediaMimeType.SVG) {
        throw new UnprocessableEntityException(MEDIA_RULE_MESSAGES.unreadableImage);
      }
      const dimensionError = dimensions ? checkDimensions(command.profile, dimensions) : null;
      if (dimensionError) throw new UnprocessableEntityException(dimensionError);
    }

    const storageKey = storageKeyFor(detected, now);
    await this.storage.put(storageKey, data, detected);

    let media: MediaFile;
    try {
      media = await this.repository.create({
        url: this.storage.url(storageKey),
        storageKey,
        originalName,
        mimeType: detected,
        sizeBytes: data.length,
        width: dimensions?.width ?? null,
        height: dimensions?.height ?? null,
        altText: command.altText?.trim() || null,
        uploadedById: command.uploadedById,
      });
    } catch (error) {
      // Sin registro el archivo quedaría huérfano en el almacenamiento.
      await this.storage.delete(storageKey).catch(() => undefined);
      throw error;
    }

    await this.audit.record({
      userId: command.uploadedById,
      action: 'media.upload',
      entity: 'media',
      entityId: media.id,
      after: {
        profile: command.profile,
        originalName: media.originalName,
        mimeType: media.mimeType,
        sizeBytes: media.sizeBytes,
        width: media.width,
        height: media.height,
        altText: media.altText,
      },
      ip: command.ip,
      userAgent: command.userAgent,
    });
    this.logger.log(`Archivo subido: ${media.id} (${media.mimeType}, ${media.sizeBytes} bytes)`);
    return media;
  }
}
