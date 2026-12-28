import {
  isBusinessDateTime,
  toBusinessDateTime,
  type PackageDetail,
  type SavePackageScheduleRequest,
} from '@atlas/shared';

/** Paso 8 (D-64): los campos `datetime-local` se leen como hora de Santiago. */
export interface ScheduleDraft {
  saleDeadlineAt: string;
  publishFrom: string;
}

export type ScheduleIssue = 'deadline' | 'publishFrom' | 'order';

export const toScheduleDraft = (detail: PackageDetail): ScheduleDraft => ({
  saleDeadlineAt: detail.saleDeadlineAt ? toBusinessDateTime(new Date(detail.saleDeadlineAt)) : '',
  publishFrom: detail.publishFrom ? toBusinessDateTime(new Date(detail.publishFrom)) : '',
});

/** Mismas reglas de formato y orden que la API; vacío = sin fecha. */
export const validateSchedule = (draft: ScheduleDraft): ScheduleIssue[] => {
  const issues: ScheduleIssue[] = [];
  if (draft.saleDeadlineAt && !isBusinessDateTime(draft.saleDeadlineAt)) issues.push('deadline');
  if (draft.publishFrom && !isBusinessDateTime(draft.publishFrom)) issues.push('publishFrom');
  // Mismo formato y zona: el orden de texto es el orden en el tiempo.
  if (issues.length === 0 && draft.saleDeadlineAt && draft.publishFrom) {
    if (draft.publishFrom >= draft.saleDeadlineAt) issues.push('order');
  }
  return issues;
};

export const toScheduleRequest = (
  draft: ScheduleDraft,
  updatedAt: string,
): SavePackageScheduleRequest => ({
  updatedAt,
  saleDeadlineAt: draft.saleDeadlineAt || null,
  publishFrom: draft.publishFrom || null,
});

export const sameSchedule = (a: ScheduleDraft, b: ScheduleDraft): boolean =>
  a.saleDeadlineAt === b.saleDeadlineAt && a.publishFrom === b.publishFrom;
