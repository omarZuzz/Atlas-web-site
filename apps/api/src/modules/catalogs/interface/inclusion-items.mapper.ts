import type { InclusionIcon } from '@atlas/shared';
import type { CruiseLineInclusionView } from '../application/list-cruise-line-inclusions.use-case.js';
import type { InclusionItemRecord } from '../domain/inclusion-item.js';
import type {
  CruiseLineInclusionResponseDto,
  InclusionItemDto,
} from './inclusion-items-response.dto.js';

export const toInclusionItemDto = (item: InclusionItemRecord): InclusionItemDto => ({
  id: item.id,
  label: item.label,
  // El DTO de entrada solo acepta íconos de la lista (`INCLUSION_ICONS`).
  icon: item.icon as InclusionIcon | null,
  suggestedType: item.suggestedType,
  isActive: item.isActive,
  updatedAt: item.updatedAt.toISOString(),
});

export const toCruiseLineInclusionDto = (
  row: CruiseLineInclusionView,
): CruiseLineInclusionResponseDto => ({
  item: toInclusionItemDto(row.item),
  kind: row.kind,
  detail: row.detail,
});
