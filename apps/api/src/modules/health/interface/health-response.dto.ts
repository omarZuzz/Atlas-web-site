import { ApiProperty } from '@nestjs/swagger';
import type { HealthResponse } from '@atlas/shared';

/** Contrato de respuesta de GET /health (documentado en Swagger). */
export class HealthResponseDto implements HealthResponse {
  @ApiProperty({ enum: ['ok'], example: 'ok' })
  status!: 'ok';

  @ApiProperty({ enum: ['ok', 'error'], example: 'ok' })
  db!: 'ok' | 'error';

  @ApiProperty({ example: '0.1.0' })
  version!: string;

  @ApiProperty({ example: '2026-12-07T15:00:00.000Z' })
  timestamp!: string;
}
