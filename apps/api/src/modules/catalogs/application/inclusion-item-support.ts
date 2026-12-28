import { ConflictException, NotFoundException } from '@nestjs/common';
import { DuplicateEntryError } from '../../../shared/persistence/persistence-errors.js';
import type {
  InclusionItemData,
  InclusionItemRecord,
  InclusionItemRepository,
} from '../domain/inclusion-item.js';
import { INCLUSION_ITEM_MESSAGES } from './catalog-messages.js';

export const findInclusionItemOrFail = async (
  items: InclusionItemRepository,
  id: string,
): Promise<InclusionItemRecord> => {
  const item = await items.findById(id);
  if (!item) throw new NotFoundException(INCLUSION_ITEM_MESSAGES.notFound);
  return item;
};

export const normalizeInclusionItem = (input: InclusionItemData): InclusionItemData => ({
  ...input,
  label: input.label.trim().replace(/\s+/g, ' '),
  icon: input.icon || null,
});

/** Texto único sin importar mayúsculas ni tildes (409 nombrando el existente). */
export const checkInclusionLabel = async (
  items: InclusionItemRepository,
  label: string,
  excludeId?: string,
): Promise<void> => {
  const existing = await items.findByLabel(label);
  if (existing && existing.id !== excludeId) {
    throw new ConflictException(INCLUSION_ITEM_MESSAGES.duplicate(existing.label));
  }
};

export const rethrowInclusionDuplicate =
  (label: string) =>
  (error: unknown): never => {
    if (error instanceof DuplicateEntryError) {
      throw new ConflictException(INCLUSION_ITEM_MESSAGES.duplicate(label));
    }
    throw error;
  };

export const inclusionItemSnapshot = (item: InclusionItemRecord) => ({
  label: item.label,
  icon: item.icon,
  suggestedType: item.suggestedType,
  isActive: item.isActive,
});
