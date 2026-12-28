import { Inject, Injectable } from '@nestjs/common';
import type { SavePackageRouteRequest } from '@atlas/shared';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { checkMediaFiles } from '../../media/application/media-checks.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import {
  PACKAGE_REPOSITORY,
  type PackageRecord,
  type PackageRepository,
} from '../domain/package.js';
import type { PackageRouteData } from '../domain/package-travel.js';
import { PACKAGE_TRAVEL_MESSAGES as M } from './package-messages.js';
import { failIfNotSaved, findForSave, orNull } from './package-step-support.js';
import { PublishedPackageRefresher } from './package-publish.use-cases.js';
import { findPackageOrFail } from './package-support.js';

/** HU-CRU-18 · Paso 6 (primera parte): mapa de la ruta y su versión móvil (perfil `map`). */
@Injectable()
export class SavePackageRouteUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly media: MediaLookupService,
    private readonly audit: AuditService,
    private readonly refresher: PublishedPackageRefresher,
  ) {}

  async execute(
    id: string,
    input: SavePackageRouteRequest,
    actor: ActorContext,
  ): Promise<PackageRecord> {
    const { before, expected } = await findForSave(this.packages, id, input.updatedAt);
    const data: PackageRouteData = {
      routeMapMediaId: orNull(input.routeMapMediaId),
      routeMapMobileMediaId: orNull(input.routeMapMobileMediaId),
    };
    const changed = [data.routeMapMediaId, data.routeMapMobileMediaId].filter(
      (mediaId): mediaId is string =>
        !!mediaId && mediaId !== before.routeMapMediaId && mediaId !== before.routeMapMobileMediaId,
    );
    if (changed.length > 0) {
      await checkMediaFiles(this.media, changed, 'map', {
        notFound: M.mapNotFound,
        profile: M.mapProfile,
      });
    }

    failIfNotSaved(await this.packages.saveRoute(id, expected, data, actor.actorId));
    await this.audit.record({
      userId: actor.actorId,
      action: 'package.route.update',
      entity: 'packages',
      entityId: id,
      before: {
        routeMapMediaId: before.routeMapMediaId,
        routeMapMobileMediaId: before.routeMapMobileMediaId,
      },
      after: { ...data },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    const after = await findPackageOrFail(this.packages, id);
    await this.refresher.afterSave(before, after);
    return after;
  }
}
