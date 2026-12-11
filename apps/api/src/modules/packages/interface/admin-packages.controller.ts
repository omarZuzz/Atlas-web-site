import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { buildPaginationMeta, PermissionKey } from '@atlas/shared';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator.js';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator.js';
import { actorFrom } from '../../../shared/http/actor.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import { CheckPackageSlugUseCase } from '../application/check-package-slug.use-case.js';
import { CreatePackageUseCase } from '../application/create-package.use-case.js';
import { DuplicatePackageUseCase } from '../application/duplicate-package.use-case.js';
import { GetPackageHistoryUseCase } from '../application/get-package-history.use-case.js';
import {
  EmptyPackageTrashUseCase,
  RestorePackageUseCase,
  TrashPackageUseCase,
  UnpublishPackageUseCase,
} from '../application/package-lifecycle.use-cases.js';
import { GetPackageUseCase } from '../application/get-package.use-case.js';
import { ListPackagesUseCase } from '../application/list-packages.use-case.js';
import { SavePackageDeparturesUseCase } from '../application/save-package-departures.use-case.js';
import { SavePackageFaresUseCase } from '../application/save-package-fares.use-case.js';
import { SavePackageGeneralUseCase } from '../application/save-package-general.use-case.js';
import { SavePackageItineraryUseCase } from '../application/save-package-itinerary.use-case.js';
import { SavePackageRouteUseCase } from '../application/save-package-route.use-case.js';
import { SavePackageTravelUseCase } from '../application/save-package-travel.use-case.js';
import {
  GetPackageCruiseLineDefaultsUseCase,
  SavePackageHighlightsUseCase,
  SavePackageInclusionsUseCase,
  SavePackageTermsUseCase,
} from '../application/package-content.use-cases.js';
import {
  GetPackagePublishCheckUseCase,
  PublishPackageUseCase,
  SavePackageScheduleUseCase,
} from '../application/package-publish.use-cases.js';
import {
  CreatePackageDto,
  PackageListQueryDto,
  PackageStatusRequestDto,
  SavePackageScheduleDto,
  SavePackageDeparturesDto,
  SavePackageFaresDto,
  SavePackageGeneralDto,
  SavePackageHighlightsDto,
  SavePackageInclusionsDto,
  SavePackageTermsDto,
  SavePackageItineraryDto,
  SavePackageRouteDto,
  SavePackageTravelDto,
  SlugCheckQueryDto,
  PackageTrashRequestDto,
  PackageVersionDto,
} from './packages.dto.js';
import {
  CreatedPackageDto,
  PackageDetailDto,
  PackageListResponseDto,
  SlugCheckResponseDto,
  PackageCruiseLineDefaultsDto,
  PackagePublishCheckDto,
  PackageHistoryResponseDto,
  PackagePurgeResultDto,
} from './packages-response.dto.js';
import { PaginationQueryDto } from '../../../shared/pagination/pagination-query.dto.js';

const READERS = [
  PermissionKey.PACKAGES_VIEW,
  PermissionKey.PACKAGES_CREATE,
  PermissionKey.PACKAGES_EDIT,
] as const;

/** EP-CRU-02 · Formulario del paquete (pasos 1 a 7; la publicación y vigencia, en los módulos 07 y 08). */
@ApiTags('admin-packages')
@Controller('admin/packages')
export class AdminPackagesController {
  constructor(
    private readonly listPackages: ListPackagesUseCase,
    private readonly checkSlug: CheckPackageSlugUseCase,
    private readonly createPackage: CreatePackageUseCase,
    private readonly duplicatePackage: DuplicatePackageUseCase,
    private readonly unpublishPackage: UnpublishPackageUseCase,
    private readonly trashPackage: TrashPackageUseCase,
    private readonly restorePackage: RestorePackageUseCase,
    private readonly emptyTrash: EmptyPackageTrashUseCase,
    private readonly history: GetPackageHistoryUseCase,
    private readonly getPackage: GetPackageUseCase,
    private readonly saveGeneral: SavePackageGeneralUseCase,
    private readonly saveDepartures: SavePackageDeparturesUseCase,
    private readonly saveFares: SavePackageFaresUseCase,
    private readonly saveItinerary: SavePackageItineraryUseCase,
    private readonly saveTravel: SavePackageTravelUseCase,
    private readonly saveRoute: SavePackageRouteUseCase,
    private readonly cruiseLineDefaults: GetPackageCruiseLineDefaultsUseCase,
    private readonly saveInclusions: SavePackageInclusionsUseCase,
    private readonly saveHighlights: SavePackageHighlightsUseCase,
    private readonly saveTerms: SavePackageTermsUseCase,
    private readonly saveSchedule: SavePackageScheduleUseCase,
    private readonly publishCheck: GetPackagePublishCheckUseCase,
    private readonly publishPackage: PublishPackageUseCase,
  ) {}

  @Get()
  @RequirePermission(...READERS)
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: PackageListResponseDto })
  async list(@Query() query: PackageListQueryDto): Promise<PackageListResponseDto> {
    const { items, totalItems, counts } = await this.listPackages.execute({
      ...query,
      search: query.search?.trim() || undefined,
    });
    return {
      data: items,
      meta: buildPaginationMeta(query.page, query.pageSize, totalItems),
      counts,
    };
  }

  /** HU-CRU-10 · criterio 2. */
  @Get('slug-check')
  @RequirePermission(PermissionKey.PACKAGES_CREATE, PermissionKey.PACKAGES_EDIT)
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: SlugCheckResponseDto })
  slug(@Query() query: SlugCheckQueryDto): Promise<SlugCheckResponseDto> {
    return this.checkSlug.execute(query.slug, query.excludeId);
  }

  /** HU-CRU-10 · criterio 3: queda Inactivo (`DRAFT`) con `created_by_id`. */
  @Post()
  @RequirePermission(PermissionKey.PACKAGES_CREATE)
  @ApiOkResponse({ type: CreatedPackageDto })
  create(
    @Body() dto: CreatePackageDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<CreatedPackageDto> {
    return this.createPackage.execute(dto, actorFrom(user, request));
  }

  /** HU-CRU-28 · criterio 3: vaciar la papelera (irreversible). */
  @Post('trash/empty')
  @RequirePermission(PermissionKey.PACKAGES_PURGE)
  @HttpCode(200)
  @ApiOkResponse({ type: PackagePurgeResultDto })
  emptyPackageTrash(
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<PackagePurgeResultDto> {
    return this.emptyTrash.execute(actorFrom(user, request));
  }

  /** HU-CRU-26 · Duplicar: la copia queda Inactiva y la crea quien duplica. */
  @Post(':id/duplicate')
  @RequirePermission(PermissionKey.PACKAGES_CREATE)
  @ApiOkResponse({ type: CreatedPackageDto })
  duplicate(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<CreatedPackageDto> {
    return this.duplicatePackage.execute(id, actorFrom(user, request));
  }

  @Get(':id')
  @RequirePermission(...READERS)
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: PackageDetailDto })
  get(@Param('id') id: string): Promise<PackageDetailDto> {
    return this.getPackage.execute(id);
  }

  /** HU-CRU-19, HU-CRU-22 y HU-CRU-23: ítems, política y propinas de la naviera para recargar. */
  @Get(':id/cruise-line-defaults')
  @RequirePermission(PermissionKey.PACKAGES_EDIT)
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: PackageCruiseLineDefaultsDto })
  defaults(@Param('id') id: string): Promise<PackageCruiseLineDefaultsDto> {
    return this.cruiseLineDefaults.execute(id);
  }

  /** Paso 1 · `package.general.update`; 409 si `updatedAt` cambió. */
  @Put(':id/general')
  @RequirePermission(PermissionKey.PACKAGES_EDIT)
  @ApiOkResponse({ type: PackageDetailDto })
  async general(
    @Param('id') id: string,
    @Body() dto: SavePackageGeneralDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<PackageDetailDto> {
    const saved = await this.saveGeneral.execute(id, dto, actorFrom(user, request));
    return this.getPackage.view(saved);
  }

  /** Paso 2 · HU-CRU-11 y HU-CRU-12 · `package.departures.update`; 409 si `updatedAt` cambió. */
  @Put(':id/departures')
  @RequirePermission(PermissionKey.PACKAGES_EDIT)
  @ApiOkResponse({ type: PackageDetailDto })
  async departures(
    @Param('id') id: string,
    @Body() dto: SavePackageDeparturesDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<PackageDetailDto> {
    const saved = await this.saveDepartures.execute(id, dto, actorFrom(user, request));
    return this.getPackage.view(saved);
  }

  /** Paso 2 · HU-CRU-13 · `package.fares.update`; 409 si `updatedAt` cambió. */
  @Put(':id/fares')
  @RequirePermission(PermissionKey.PACKAGES_EDIT)
  @ApiOkResponse({ type: PackageDetailDto })
  async fares(
    @Param('id') id: string,
    @Body() dto: SavePackageFaresDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<PackageDetailDto> {
    const saved = await this.saveFares.execute(id, dto, actorFrom(user, request));
    return this.getPackage.view(saved);
  }

  /** Paso 3 · HU-CRU-15 · `package.itinerary.update`; 409 si `updatedAt` cambió. */
  @Put(':id/itinerary')
  @RequirePermission(PermissionKey.PACKAGES_EDIT)
  @ApiOkResponse({ type: PackageDetailDto })
  async itinerary(
    @Param('id') id: string,
    @Body() dto: SavePackageItineraryDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<PackageDetailDto> {
    const saved = await this.saveItinerary.execute(id, dto, actorFrom(user, request));
    return this.getPackage.view(saved);
  }

  /** Paso 4 · HU-CRU-16 y HU-CRU-17 · `package.travel.update`; 409 si `updatedAt` cambió. */
  @Put(':id/travel')
  @RequirePermission(PermissionKey.PACKAGES_EDIT)
  @ApiOkResponse({ type: PackageDetailDto })
  async travel(
    @Param('id') id: string,
    @Body() dto: SavePackageTravelDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<PackageDetailDto> {
    const saved = await this.saveTravel.execute(id, dto, actorFrom(user, request));
    return this.getPackage.view(saved);
  }

  /** Paso 6 · HU-CRU-18 · `package.route.update`; 409 si `updatedAt` cambió. */
  @Put(':id/route')
  @RequirePermission(PermissionKey.PACKAGES_EDIT)
  @ApiOkResponse({ type: PackageDetailDto })
  async route(
    @Param('id') id: string,
    @Body() dto: SavePackageRouteDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<PackageDetailDto> {
    const saved = await this.saveRoute.execute(id, dto, actorFrom(user, request));
    return this.getPackage.view(saved);
  }

  /** Paso 5 · HU-CRU-19 · `package.inclusions.update`; 409 si `updatedAt` cambió. */
  @Put(':id/inclusions')
  @RequirePermission(PermissionKey.PACKAGES_EDIT)
  @ApiOkResponse({ type: PackageDetailDto })
  async inclusions(
    @Param('id') id: string,
    @Body() dto: SavePackageInclusionsDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<PackageDetailDto> {
    const saved = await this.saveInclusions.execute(id, dto, actorFrom(user, request));
    return this.getPackage.view(saved);
  }

  /** Paso 6 · HU-CRU-20 · `package.highlights.update`; 409 si `updatedAt` cambió. */
  @Put(':id/highlights')
  @RequirePermission(PermissionKey.PACKAGES_EDIT)
  @ApiOkResponse({ type: PackageDetailDto })
  async highlights(
    @Param('id') id: string,
    @Body() dto: SavePackageHighlightsDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<PackageDetailDto> {
    const saved = await this.saveHighlights.execute(id, dto, actorFrom(user, request));
    return this.getPackage.view(saved);
  }

  /** Paso 7 · HU-CRU-21 a HU-CRU-23 · `package.terms.update`; 409 si `updatedAt` cambió. */
  @Put(':id/terms')
  @RequirePermission(PermissionKey.PACKAGES_EDIT)
  @ApiOkResponse({ type: PackageDetailDto })
  async terms(
    @Param('id') id: string,
    @Body() dto: SavePackageTermsDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<PackageDetailDto> {
    const saved = await this.saveTerms.execute(id, dto, actorFrom(user, request));
    return this.getPackage.view(saved);
  }

  /** Paso 8 (D-64) · `package.schedule.update`; 409 si `updatedAt` cambió. */
  @Put(':id/schedule')
  @RequirePermission(PermissionKey.PACKAGES_EDIT)
  @ApiOkResponse({ type: PackageDetailDto })
  async schedule(
    @Param('id') id: string,
    @Body() dto: SavePackageScheduleDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<PackageDetailDto> {
    const saved = await this.saveSchedule.execute(id, dto, actorFrom(user, request));
    return this.getPackage.view(saved);
  }

  /** D-63 · Lo que falta para publicar, con el paso de cada faltante. */
  @Get(':id/publish-check')
  @RequirePermission(...READERS)
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: PackagePublishCheckDto })
  check(@Param('id') id: string): Promise<PackagePublishCheckDto> {
    return this.publishCheck.execute(id);
  }

  /** HU-CRU-29 adaptada (D-17) · Publicar un paquete completo; 422 con lo que falta. */
  @Post(':id/publish')
  @RequirePermission(PermissionKey.PACKAGES_PUBLISH)
  @HttpCode(200)
  @ApiOkResponse({ type: PackageDetailDto })
  async publish(
    @Param('id') id: string,
    @Body() dto: PackageStatusRequestDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<PackageDetailDto> {
    const saved = await this.publishPackage.execute(
      id,
      dto.updatedAt,
      actorFrom(user, request),
      user.roles,
    );
    return this.getPackage.view(saved);
  }

  /** HU-CRU-27 · Despublicar con motivo: vuelve a Inactivo y deja de verse en el sitio. */
  @Post(':id/unpublish')
  @RequirePermission(PermissionKey.PACKAGES_PUBLISH)
  @HttpCode(200)
  @ApiOkResponse({ type: PackageDetailDto })
  async unpublish(
    @Param('id') id: string,
    @Body() dto: PackageStatusRequestDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<PackageDetailDto> {
    const saved = await this.unpublishPackage.execute({
      id,
      updatedAt: dto.updatedAt,
      reason: dto.reason,
      actor: actorFrom(user, request),
      roles: user.roles,
    });
    return this.getPackage.view(saved);
  }

  /** HU-CRU-28 · criterio 1: a la papelera, confirmando con el título. */
  @Post(':id/trash')
  @RequirePermission(PermissionKey.PACKAGES_TRASH)
  @HttpCode(200)
  @ApiOkResponse({ type: PackageDetailDto })
  async trash(
    @Param('id') id: string,
    @Body() dto: PackageTrashRequestDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<PackageDetailDto> {
    const saved = await this.trashPackage.execute({
      id,
      updatedAt: dto.updatedAt,
      confirmTitle: dto.confirmTitle,
      actor: actorFrom(user, request),
      roles: user.roles,
    });
    return this.getPackage.view(saved);
  }

  /** HU-CRU-28 · criterio 2: restaurar desde la papelera (vuelve a Inactivo). */
  @Post(':id/restore')
  @RequirePermission(PermissionKey.PACKAGES_TRASH)
  @HttpCode(200)
  @ApiOkResponse({ type: PackageDetailDto })
  async restore(
    @Param('id') id: string,
    @Body() dto: PackageVersionDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<PackageDetailDto> {
    const saved = await this.restorePackage.execute({
      id,
      updatedAt: dto.updatedAt,
      actor: actorFrom(user, request),
      roles: user.roles,
    });
    return this.getPackage.view(saved);
  }

  /** HU-CRU-52 · Historial del paquete, del más reciente al más antiguo. */
  @Get(':id/history')
  @RequirePermission(...READERS)
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: PackageHistoryResponseDto })
  packageHistory(
    @Param('id') id: string,
    @Query() query: PaginationQueryDto,
  ): Promise<PackageHistoryResponseDto> {
    return this.history.execute(id, query.page, query.pageSize);
  }
}
