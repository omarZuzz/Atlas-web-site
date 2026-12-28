import { SLUG_MAX_LENGTH, SLUG_PATTERN, toSlug } from '@atlas/shared';

export const REGION_NAME_MAX = 100;
export const EVENT_NAME_MAX = 120;

export type FieldError = 'required' | 'tooLong' | 'invalid' | 'order';

export interface SlugDraft {
  name: string;
  /** Lo que escribió la persona; vacío = se genera del nombre. */
  slug: string;
}

/** Slug que se guardará: el escrito o el generado del nombre. */
export const effectiveSlug = (draft: SlugDraft): string => draft.slug.trim() || toSlug(draft.name);

const nameError = (name: string, max: number): FieldError | undefined => {
  const value = name.trim();
  if (!value) return 'required';
  return value.length > max ? 'tooLong' : undefined;
};

const slugError = (draft: SlugDraft): FieldError | undefined => {
  const slug = effectiveSlug(draft);
  if (!slug) return 'required';
  return SLUG_PATTERN.test(slug) && slug.length <= SLUG_MAX_LENGTH ? undefined : 'invalid';
};

const compact = <T extends string>(errors: Partial<Record<T, FieldError | undefined>>) =>
  Object.fromEntries(Object.entries(errors).filter(([, value]) => value)) as Partial<
    Record<T, FieldError>
  >;

export const validateRegion = (draft: SlugDraft) =>
  compact({ name: nameError(draft.name, REGION_NAME_MAX), slug: slugError(draft) });

export interface SpecialEventDraft extends SlugDraft {
  startsOn: string;
  endsOn: string;
}

export const validateSpecialEvent = (draft: SpecialEventDraft) =>
  compact({
    name: nameError(draft.name, EVENT_NAME_MAX),
    slug: slugError(draft),
    endsOn: draft.startsOn && draft.endsOn && draft.endsOn < draft.startsOn ? 'order' : undefined,
  });

/** Cuerpo del POST/PUT: envía el slug efectivo y las fechas vacías como null. */
export const toEventRequest = (draft: SpecialEventDraft) => ({
  name: draft.name.trim(),
  slug: effectiveSlug(draft),
  startsOn: draft.startsOn || null,
  endsOn: draft.endsOn || null,
});
