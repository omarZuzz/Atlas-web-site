import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { endOfBusinessDay, startOfBusinessDay } from '@atlas/shared';
import { DuplicateEntryError } from '../../../shared/persistence/persistence-errors.js';
import type {
  SpecialEventData,
  SpecialEventRecord,
  SpecialEventRepository,
} from '../domain/special-event.js';
import { SPECIAL_EVENT_MESSAGES } from './destination-messages.js';
import { resolveSlug } from './resolve-slug.js';

export interface SpecialEventInput {
  name: string;
  slug?: string;
  /** Fechas de Santiago `AAAA-MM-DD`, ambos días incluidos. */
  startsOn: string | null;
  endsOn: string | null;
}

/** Normaliza la entrada: vigencia en UTC, fin ≥ inicio y slug único (409). */
export const prepareSpecialEvent = async (
  events: SpecialEventRepository,
  input: SpecialEventInput,
  excludeId?: string,
): Promise<SpecialEventData> => {
  if (input.startsOn && input.endsOn && input.endsOn < input.startsOn) {
    throw new BadRequestException(SPECIAL_EVENT_MESSAGES.datesOrder);
  }
  const data: SpecialEventData = {
    name: input.name.trim(),
    slug: resolveSlug(input.name, input.slug),
    startsAt: input.startsOn ? startOfBusinessDay(input.startsOn) : null,
    endsAt: input.endsOn ? endOfBusinessDay(input.endsOn) : null,
  };
  if (await events.slugTaken(data.slug, excludeId)) {
    throw new ConflictException(SPECIAL_EVENT_MESSAGES.duplicateSlug);
  }
  return data;
};

export const rethrowEventDuplicate = (error: unknown): never => {
  if (error instanceof DuplicateEntryError) {
    throw new ConflictException(SPECIAL_EVENT_MESSAGES.duplicateSlug);
  }
  throw error;
};

export const findEventOrFail = async (
  events: SpecialEventRepository,
  id: string,
): Promise<SpecialEventRecord> => {
  const event = await events.findById(id);
  if (!event) throw new NotFoundException(SPECIAL_EVENT_MESSAGES.notFound);
  return event;
};

/** Lo que se guarda en la auditoría de un evento. */
export const eventSnapshot = (event: SpecialEventRecord) => ({
  name: event.name,
  slug: event.slug,
  startsAt: event.startsAt?.toISOString() ?? null,
  endsAt: event.endsAt?.toISOString() ?? null,
  isActive: event.isActive,
});
