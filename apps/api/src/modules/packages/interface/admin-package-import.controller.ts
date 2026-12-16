import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Post,
  Req,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { PACKAGE_IMPORT_MAX_BYTES, PACKAGE_IMPORT_MODES, PermissionKey } from '@atlas/shared';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator.js';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator.js';
import { actorFrom } from '../../../shared/http/actor.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import {
  GetPackageImportTemplateUseCase,
  PACKAGE_IMPORT_TEMPLATE_FILE_NAME,
} from '../application/get-package-import-template.use-case.js';
import { ImportPackagesUseCase } from '../application/import-packages.use-case.js';
import { PACKAGE_IMPORT_MESSAGES as M } from '../application/package-messages.js';
import { ImportUploadErrorInterceptor } from './import-upload-error.interceptor.js';
import { PackageImportReportDto, PackageImportRequestDto } from './package-import.dto.js';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

interface UploadedImportFile {
  buffer: Buffer;
  originalname: string;
}

/** HU-CRU-54 · Importar cruceros desde la plantilla de Excel (D-87). */
@ApiTags('admin-packages')
@Controller('admin/packages/import')
export class AdminPackageImportController {
  constructor(
    private readonly template: GetPackageImportTemplateUseCase,
    private readonly importPackages: ImportPackagesUseCase,
  ) {}

  @Get('template')
  @RequirePermission(PermissionKey.PACKAGES_CREATE)
  @Header('Cache-Control', 'no-store')
  @Header('Content-Type', XLSX_MIME)
  @Header('Content-Disposition', `attachment; filename="${PACKAGE_IMPORT_TEMPLATE_FILE_NAME}"`)
  @ApiOkResponse({ description: 'Plantilla vacía (.xlsx).' })
  download(): StreamableFile {
    return new StreamableFile(this.template.execute());
  }

  /** `preview` no guarda nada; `create` crea los cruceros Inactivos (`package.import`). */
  @Post()
  @RequirePermission(PermissionKey.PACKAGES_CREATE)
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @UseInterceptors(
    ImportUploadErrorInterceptor,
    FileInterceptor('file', {
      limits: { fileSize: PACKAGE_IMPORT_MAX_BYTES, files: 1, fields: 2 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'mode'],
      properties: {
        file: { type: 'string', format: 'binary' },
        mode: { type: 'string', enum: [...PACKAGE_IMPORT_MODES] },
      },
    },
  })
  @ApiOkResponse({ type: PackageImportReportDto })
  run(
    @UploadedFile() file: UploadedImportFile | undefined,
    @Body() dto: PackageImportRequestDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<PackageImportReportDto> {
    if (!file) throw new BadRequestException(M.missingFile);
    return this.importPackages.execute(
      {
        data: file.buffer,
        // multer entrega el nombre en latin1; los navegadores lo envían en UTF-8.
        fileName: Buffer.from(file.originalname, 'latin1').toString('utf8'),
        mode: dto.mode,
        roles: user.roles,
      },
      actorFrom(user, request),
    );
  }
}
