import { BadRequestException } from '@nestjs/common';
import { SLUG_MAX_LENGTH, SLUG_PATTERN, toSlug } from '@atlas/shared';
import { SLUG_MESSAGES } from './destination-messages.js';

/** Slug escrito o, si viene vacío, generado del nombre (HU-CRU-09). */
export const resolveSlug = (name: string, slug: string | undefined): string => {
  const value = slug?.trim() ? slug.trim() : toSlug(name);
  if (!value) throw new BadRequestException(SLUG_MESSAGES.empty);
  if (!SLUG_PATTERN.test(value) || value.length > SLUG_MAX_LENGTH) {
    throw new BadRequestException(SLUG_MESSAGES.invalid);
  }
  return value;
};
