import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';
import {
  CONDITIONS_BODY_MAX,
  type ConditionTemplate,
  type GeneralConditionTemplateResponse,
  type SaveConditionTemplateRequest,
} from '@atlas/shared';

/** Margen para lo que el saneador quita (etiquetas, espacios); el límite real va tras sanear. */
const BODY_RAW_MAX = CONDITIONS_BODY_MAX * 2;

export class SaveConditionTemplateDto implements SaveConditionTemplateRequest {
  @ApiProperty({
    description:
      'Texto plano: párrafos separados por una línea en blanco y viñetas con "- ". Hasta 10.000 caracteres.',
  })
  @IsString({ message: 'El texto de la plantilla debe ser texto.' })
  @MaxLength(BODY_RAW_MAX, { message: 'El texto de la plantilla es demasiado largo.' })
  body!: string;
}

export class ConditionTemplateDto implements ConditionTemplate {
  @ApiProperty() id!: string;
  @ApiProperty() body!: string;
  @ApiProperty() updatedAt!: string;
}

export class GeneralConditionTemplateResponseDto implements GeneralConditionTemplateResponse {
  @ApiProperty({ type: ConditionTemplateDto, nullable: true }) data!: ConditionTemplateDto | null;
}
