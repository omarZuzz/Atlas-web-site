import { Inject, Injectable } from '@nestjs/common';
import {
  CRUISE_LINE_REPOSITORY,
  type CruiseLineRecord,
  type CruiseLineRepository,
} from '../domain/cruise-line.js';

/** HU-CRU-01 · criterio 4: una naviera inactiva no aparece al crear un barco. */
@Injectable()
export class ListCruiseLineOptionsUseCase {
  constructor(@Inject(CRUISE_LINE_REPOSITORY) private readonly lines: CruiseLineRepository) {}

  execute(): Promise<CruiseLineRecord[]> {
    return this.lines.listActive();
  }
}
