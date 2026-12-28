import { Inject, Injectable } from '@nestjs/common';
import {
  SPECIAL_EVENT_REPOSITORY,
  type SpecialEventRecord,
  type SpecialEventRepository,
} from '../domain/special-event.js';
import { findEventOrFail } from './special-event-support.js';

@Injectable()
export class GetSpecialEventUseCase {
  constructor(@Inject(SPECIAL_EVENT_REPOSITORY) private readonly events: SpecialEventRepository) {}

  execute(id: string): Promise<SpecialEventRecord> {
    return findEventOrFail(this.events, id);
  }
}
