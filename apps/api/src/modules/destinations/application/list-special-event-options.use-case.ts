import { Inject, Injectable } from '@nestjs/common';
import {
  SPECIAL_EVENT_REPOSITORY,
  type SpecialEventRecord,
  type SpecialEventRepository,
} from '../domain/special-event.js';

/** HU-CRU-09 · criterio 2: el selector del paquete no ofrece eventos inactivos ni vencidos. */
@Injectable()
export class ListSpecialEventOptionsUseCase {
  constructor(@Inject(SPECIAL_EVENT_REPOSITORY) private readonly events: SpecialEventRepository) {}

  execute(now: Date = new Date()): Promise<SpecialEventRecord[]> {
    return this.events.listSelectable(now);
  }
}
