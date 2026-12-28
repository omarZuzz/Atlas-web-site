import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../../audit/application/audit.service.js';
import { MEDIA_REPOSITORY, type MediaFile, type MediaRepository } from '../domain/media-file.js';
import { MEDIA_MESSAGES } from './media-messages.js';

export interface UpdateMediaAltTextCommand {
  id: string;
  altText: string | null;
  userId: string;
  ip: string | null;
  userAgent: string | null;
}

/** HU-CRU-50: texto alternativo del archivo (accesibilidad y SEO de las imágenes). */
@Injectable()
export class UpdateMediaAltTextUseCase {
  constructor(
    @Inject(MEDIA_REPOSITORY) private readonly repository: MediaRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(command: UpdateMediaAltTextCommand): Promise<MediaFile> {
    const current = await this.repository.findById(command.id);
    if (!current) throw new NotFoundException(MEDIA_MESSAGES.notFound);

    const altText = command.altText?.trim() || null;
    if (altText === current.altText) return current;

    const updated = await this.repository.updateAltText(command.id, altText);
    await this.audit.record({
      userId: command.userId,
      action: 'media.update',
      entity: 'media',
      entityId: command.id,
      before: { altText: current.altText },
      after: { altText: updated.altText },
      ip: command.ip,
      userAgent: command.userAgent,
    });
    return updated;
  }
}
