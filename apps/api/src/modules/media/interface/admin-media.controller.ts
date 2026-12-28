import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { MEDIA_MAX_UPLOAD_BYTES, MEDIA_PROFILE_NAMES, PermissionKey } from '@atlas/shared';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator.js';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import { DeleteMediaUseCase } from '../application/delete-media.use-case.js';
import { ListMediaUseCase } from '../application/list-media.use-case.js';
import { UpdateMediaAltTextUseCase } from '../application/update-media-alt-text.use-case.js';
import { UploadMediaUseCase } from '../application/upload-media.use-case.js';
import { ListMediaQueryDto, UpdateMediaDto, UploadMediaDto } from './media.dto.js';
import { MediaFileDto, MediaListResponseDto } from './media-response.dto.js';
import { toMediaResponse } from './media-response.mapper.js';
import { UPLOAD_MESSAGES, UploadErrorInterceptor } from './upload-error.interceptor.js';

/** Lo que usamos del archivo que entrega multer (almacenamiento en memoria). */
interface UploadedMediaFile {
  buffer: Buffer;
  originalname: string;
}

const context = (request: Request) => ({
  ip: request.ip ?? null,
  userAgent: request.get('user-agent') ?? null,
});

/**
 * HU-CRU-50 · Biblioteca de archivos del panel. Editar y borrar exigen `catalogs.manage` (D-20); ver
 * y subir, también editores de paquetes (D-48).
 */
@ApiTags('admin-media')
@RequirePermission(PermissionKey.CATALOGS_MANAGE)
@Controller('admin/media')
export class AdminMediaController {
  constructor(
    private readonly uploadMedia: UploadMediaUseCase,
    private readonly listMedia: ListMediaUseCase,
    private readonly updateMediaAltText: UpdateMediaAltTextUseCase,
    private readonly deleteMedia: DeleteMediaUseCase,
  ) {}

  /** D-48: también quien crea o edita paquetes (portada, PDF). */
  @Get()
  @RequirePermission(
    PermissionKey.CATALOGS_MANAGE,
    PermissionKey.PACKAGES_CREATE,
    PermissionKey.PACKAGES_EDIT,
  )
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: MediaListResponseDto })
  async list(@Query() query: ListMediaQueryDto): Promise<MediaListResponseDto> {
    const result = await this.listMedia.execute(query);
    return { data: result.data.map(toMediaResponse), meta: result.meta };
  }

  @Post()
  @RequirePermission(
    PermissionKey.CATALOGS_MANAGE,
    PermissionKey.PACKAGES_CREATE,
    PermissionKey.PACKAGES_EDIT,
  )
  @UseInterceptors(
    UploadErrorInterceptor,
    // En memoria: el archivo se valida por contenido antes de tocar el disco. Límite duro = el
    // mayor de los perfiles; el de cada perfil lo aplica el caso de uso con su mensaje.
    FileInterceptor('file', { limits: { fileSize: MEDIA_MAX_UPLOAD_BYTES, files: 1, fields: 5 } }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'profile'],
      properties: {
        file: { type: 'string', format: 'binary' },
        profile: { type: 'string', enum: MEDIA_PROFILE_NAMES },
        altText: { type: 'string' },
      },
    },
  })
  @ApiOkResponse({ type: MediaFileDto })
  async upload(
    @UploadedFile() file: UploadedMediaFile | undefined,
    @Body() dto: UploadMediaDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<MediaFileDto> {
    if (!file) throw new BadRequestException(UPLOAD_MESSAGES.missingFile);
    const media = await this.uploadMedia.execute({
      profile: dto.profile,
      data: file.buffer,
      // multer entrega el nombre en latin1; los navegadores lo envían en UTF-8.
      originalName: Buffer.from(file.originalname, 'latin1').toString('utf8'),
      altText: dto.altText ?? null,
      uploadedById: user.id,
      ...context(request),
    });
    return toMediaResponse(media);
  }

  @Patch(':id')
  @ApiOkResponse({ type: MediaFileDto })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateMediaDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<MediaFileDto> {
    const media = await this.updateMediaAltText.execute({
      id,
      altText: dto.altText ?? null,
      userId: user.id,
      ...context(request),
    });
    return toMediaResponse(media);
  }

  /** 409 con la lista de lugares si el archivo está en uso (criterio 5). */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<void> {
    return this.deleteMedia.execute({ id, userId: user.id, ...context(request) });
  }
}
