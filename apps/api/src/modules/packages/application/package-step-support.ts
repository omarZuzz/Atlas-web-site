import { ConflictException } from '@nestjs/common';
import type { PackageRecord, PackageRepository } from '../domain/package.js';
import { PACKAGE_MESSAGES } from './package-messages.js';
import { findPackageOrFail } from './package-support.js';

/** Lee el paquete y exige que nadie lo haya guardado después de `updatedAt` (RNF-CRU-15). */
export const findForSave = async (
  packages: PackageRepository,
  id: string,
  updatedAt: string,
): Promise<{ before: PackageRecord; expected: Date }> => {
  const before = await findPackageOrFail(packages, id);
  const expected = new Date(updatedAt);
  if (before.updatedAt.getTime() !== expected.getTime()) {
    throw new ConflictException(PACKAGE_MESSAGES.conflict);
  }
  return { before, expected };
};

export const failIfNotSaved = (saved: boolean): void => {
  if (!saved) throw new ConflictException(PACKAGE_MESSAGES.conflict);
};

export const orNull = (text: string | null | undefined): string | null => text?.trim() || null;
