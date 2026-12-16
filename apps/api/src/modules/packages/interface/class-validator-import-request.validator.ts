import { Injectable } from '@nestjs/common';
import { plainToInstance, type ClassConstructor } from 'class-transformer';
import { validate, type ValidationError } from 'class-validator';
import type { ImportRequestValidator, ImportStepName } from '../domain/package-import.js';
import {
  CreatePackageDto,
  SavePackageDeparturesDto,
  SavePackageFaresDto,
  SavePackageGeneralDto,
  SavePackageInclusionsDto,
  SavePackageItineraryDto,
  SavePackageScheduleDto,
  SavePackageTermsDto,
  SavePackageTravelDto,
} from './packages.dto.js';

const DTO_BY_STEP: Record<ImportStepName, ClassConstructor<object>> = {
  create: CreatePackageDto,
  general: SavePackageGeneralDto,
  departures: SavePackageDeparturesDto,
  fares: SavePackageFaresDto,
  itinerary: SavePackageItineraryDto,
  travel: SavePackageTravelDto,
  inclusions: SavePackageInclusionsDto,
  terms: SavePackageTermsDto,
  schedule: SavePackageScheduleDto,
};

const messages = (errors: readonly ValidationError[]): string[] =>
  errors.flatMap((error) => [
    ...Object.values(error.constraints ?? {}),
    ...messages(error.children ?? []),
  ]);

/**
 * HU-CRU-54 · Valida cada paso importado con el DTO del formulario y las mismas opciones del
 * `ValidationPipe` global (`main.ts`), así el Excel no se salta ninguna regla de entrada.
 */
@Injectable()
export class ClassValidatorImportRequestValidator implements ImportRequestValidator {
  async problems(step: ImportStepName, body: object): Promise<string[]> {
    const instance = plainToInstance(DTO_BY_STEP[step], body);
    const errors = await validate(instance, { whitelist: true, forbidNonWhitelisted: true });
    return [...new Set(messages(errors))];
  }
}
