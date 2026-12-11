import { Controller, Header, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CronEndpoint } from '../../../shared/decorators/cron-endpoint.decorator.js';
import { ExpirePackagesUseCase } from '../application/expire-packages.use-case.js';
import { PurgePackageTrashUseCase } from '../application/package-lifecycle.use-cases.js';
import { ExpirePackagesResultDto, PackagePurgeResultDto } from './packages-response.dto.js';

/** Tareas programadas de paquetes (Cron Jobs de cPanel). */
@ApiTags('internal-cron')
@CronEndpoint()
@Controller('internal/cron')
export class CronPackagesController {
  constructor(
    private readonly purgeTrash: PurgePackageTrashUseCase,
    private readonly expirePackages: ExpirePackagesUseCase,
  ) {}

  /**
   * HU-CRU-31 · Cada 15 minutos: publica los programados, vence salidas pasadas y apaga los
   * paquetes con la fecha límite cumplida o sin salidas.
   */
  @Post('expire-packages')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: ExpirePackagesResultDto })
  expire(): Promise<ExpirePackagesResultDto> {
    return this.expirePackages.execute();
  }

  /** HU-CRU-35 · Diaria: borra lo que lleva más de `packages.trash_retention_days` en la papelera. */
  @Post('purge-trash')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: PackagePurgeResultDto })
  purge(): Promise<PackagePurgeResultDto> {
    return this.purgeTrash.execute();
  }
}
