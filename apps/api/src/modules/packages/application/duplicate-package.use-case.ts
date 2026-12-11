import { Inject, Injectable } from '@nestjs/common';
import { PACKAGE_TITLE_MAX, packageSlug, toBusinessDate } from '@atlas/shared';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { PACKAGE_REPOSITORY, type PackageRepository } from '../domain/package.js';
import { findPackageOrFail, freeSlug } from './package-support.js';

const COPY_SUFFIX = ' (copia)';
/** Slug de respaldo si el título no deja letras ni números. */
const FALLBACK_SLUG = 'paquete-copia';

/** Título de la copia: «<título> (copia)», recortando el original para no pasar de 120. */
export const copyTitle = (title: string): string =>
  `${title.slice(0, PACKAGE_TITLE_MAX - COPY_SUFFIX.length).trimEnd()}${COPY_SUFFIX}`;

/**
 * HU-CRU-26 · Duplicar: copia el paquete con todos sus pasos como Inactivo, sin salidas vencidas,
 * sin fecha límite ni de publicación, con los mismos archivos y creado por quien duplica.
 */
@Injectable()
export class DuplicatePackageUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(
    sourceId: string,
    actor: ActorContext,
    now: Date = new Date(),
  ): Promise<{ id: string }> {
    const source = await findPackageOrFail(this.packages, sourceId);
    const title = copyTitle(source.title);
    const slug = await freeSlug(this.packages, packageSlug(title) || FALLBACK_SLUG);
    const created = await this.packages.duplicate(source.id, {
      title,
      slug,
      createdById: actor.actorId,
      today: toBusinessDate(now),
    });
    await this.audit.record({
      userId: actor.actorId,
      action: 'package.duplicate',
      entity: 'packages',
      entityId: created.id,
      before: null,
      after: { sourceId: source.id, title, slug },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return created;
  }
}
