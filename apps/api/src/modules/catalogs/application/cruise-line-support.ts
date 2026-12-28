import { ConflictException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { fitsMediaProfile } from '@atlas/shared';
import { DuplicateEntryError } from '../../../shared/persistence/persistence-errors.js';
import type { MediaLookupService } from '../../media/application/media-lookup.service.js';
import type {
  CruiseLineData,
  CruiseLineRecord,
  CruiseLineRepository,
} from '../domain/cruise-line.js';
import { CRUISE_LINE_MESSAGES } from './catalog-messages.js';

export const findCruiseLineOrFail = async (
  lines: CruiseLineRepository,
  id: string,
): Promise<CruiseLineRecord> => {
  const line = await lines.findById(id);
  if (!line) throw new NotFoundException(CRUISE_LINE_MESSAGES.notFound);
  return line;
};

/** Nombre único (409) y logo existente con perfil `logo` (422). */
export const prepareCruiseLine = async (
  lines: CruiseLineRepository,
  media: MediaLookupService,
  input: CruiseLineData,
  excludeId?: string,
): Promise<CruiseLineData> => {
  const data: CruiseLineData = {
    ...input,
    name: input.name.trim(),
    tipsNotes: input.tipsNotes?.trim() || null,
  };
  if (await lines.nameTaken(data.name, excludeId)) {
    throw new ConflictException(CRUISE_LINE_MESSAGES.duplicateName);
  }
  const logo = (await media.findViews([data.logoMediaId])).get(data.logoMediaId);
  if (!logo) throw new UnprocessableEntityException(CRUISE_LINE_MESSAGES.logoNotFound);
  if (!fitsMediaProfile(logo, 'logo')) {
    throw new UnprocessableEntityException(CRUISE_LINE_MESSAGES.logoProfile);
  }
  return data;
};

export const rethrowCruiseLineDuplicate = (error: unknown): never => {
  if (error instanceof DuplicateEntryError) {
    throw new ConflictException(CRUISE_LINE_MESSAGES.duplicateName);
  }
  throw error;
};

/** Lo que se guarda en la auditoría de una naviera. */
export const cruiseLineSnapshot = (line: CruiseLineRecord) => ({
  name: line.name,
  logoMediaId: line.logoMediaId,
  tipsPrepaidPerNightUsd: line.tipsPrepaidPerNightUsd,
  tipsOnboardPerNightUsd: line.tipsOnboardPerNightUsd,
  tipsNotes: line.tipsNotes,
  isActive: line.isActive,
});
