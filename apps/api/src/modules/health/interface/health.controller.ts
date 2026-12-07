import { Controller, Get, Header } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../../../shared/decorators/public.decorator.js';
import { CheckHealthUseCase } from '../application/check-health.use-case.js';
import { HealthResponseDto } from './health-response.dto.js';
import { toHealthResponse } from './health-response.mapper.js';

/** Controller sin lógica: llama al caso de uso y mapea la respuesta. */
@ApiTags('health')
@Public()
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(private readonly checkHealth: CheckHealthUseCase) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: HealthResponseDto })
  async get(): Promise<HealthResponseDto> {
    return toHealthResponse(await this.checkHealth.execute());
  }
}
