'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  ApiRoutes,
  PACKAGE_BADGE_LABEL_MAX,
  PACKAGE_BADGES_MAX,
  PACKAGE_DESCRIPTION_MAX,
  PACKAGE_META_DESCRIPTION_MAX,
  PACKAGE_META_TITLE_MAX,
  PACKAGE_NIGHTS,
  PACKAGE_PDF_URL_MAX,
  PACKAGE_SLUG_MAX,
  PACKAGE_SUMMARY_MAX,
  PACKAGE_TITLE_MAX,
  defaultMetaDescription,
  defaultMetaTitle,
  packageDetailSchema,
  packageSlug,
  slugCheckResponseSchema,
  type CatalogOption,
  type PackageDetail,
} from '@atlas/shared';
import { AuthField } from '@/components/admin/auth/auth-field';
import { moveItem } from '@/components/admin/catalog/sortable-state';
import { MediaPicker } from '@/components/admin/media/media-picker';
import { PortPicker } from '@/components/admin/ports/port-picker';
import { packageCopy as copy } from '@/data/package-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient } from '@/lib/api-client';
import {
  sameGeneral,
  durationFromItinerary,
  toGeneralDraft,
  toGeneralRequest,
  validateGeneral,
  type GeneralDraft,
  type GeneralErrors,
  type GeneralField,
} from './package-general-state';
import { SelectField, textAreaClass } from './select-field';
import { CruiseLineShipFields } from './cruise-line-ship-fields';
import { ShipPreviewCard } from './ship-preview-card';

const fieldErrors = copy.errors;
const cardClass = 'flex flex-col gap-4 rounded-card bg-white p-6 shadow-card';
const iconButton =
  'rounded-[var(--radius-field)] px-2 py-1 text-sm text-navy hover:bg-bg-soft disabled:opacity-40';

const MAX: Partial<Record<GeneralField, number>> = {
  title: PACKAGE_TITLE_MAX,
  summary: PACKAGE_SUMMARY_MAX,
  description: PACKAGE_DESCRIPTION_MAX,
  metaTitle: PACKAGE_META_TITLE_MAX,
  metaDescription: PACKAGE_META_DESCRIPTION_MAX,
};

const messageFor = (field: GeneralField, errors: GeneralErrors): string | undefined => {
  const issue = errors[field];
  if (!issue) return undefined;
  if (issue === 'tooLong') return fieldErrors.tooLong(MAX[field] ?? 0);
  switch (field) {
    case 'cruiseLineId':
      return fieldErrors.cruiseLine;
    case 'shipId':
      return fieldErrors.ship;
    case 'regionId':
      return fieldErrors.region;
    case 'port':
      return fieldErrors.port;
    case 'duration':
      return fieldErrors.duration;
    case 'slug':
      return issue === 'invalid' ? fieldErrors.slug : fieldErrors.required;
    case 'badges':
      return fieldErrors.badges;
    case 'pdf':
      return fieldErrors.pdfBoth;
    default:
      return fieldErrors.required;
  }
};

/** HU-CRU-10 · Paso 1: datos generales. Se guarda como borrador. */
export function PackageGeneralForm({
  initial,
  cruiseLines,
  regions,
  events,
  canCreatePort,
  onDirtyChange,
}: {
  initial: PackageDetail;
  cruiseLines: CatalogOption[];
  regions: CatalogOption[];
  events: CatalogOption[];
  canCreatePort: boolean;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const [detail, setDetail] = useState(initial);
  const [saved, setSaved] = useState(() => toGeneralDraft(initial));
  const [draft, setDraft] = useState(saved);
  const fromItinerary = durationFromItinerary(detail, draft.durationIsManual);
  const [slugEdited, setSlugEdited] = useState(true);
  const [slugNote, setSlugNote] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const errors = validateGeneral(draft);
  const show = (field: GeneralField) => (touched ? messageFor(field, errors) : undefined);
  const dirty = !sameGeneral(draft, saved);

  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const update = (patch: Partial<GeneralDraft>) => {
    setStatus(null);
    setDraft((d) => ({ ...d, ...patch }));
  };

  // La naviera del barco guardado puede no estar en el selector (inactiva): se muestra igual.
  const lineOptions = cruiseLines.some((line) => line.id === initial.ship.cruiseLine.id)
    ? cruiseLines
    : [{ id: initial.ship.cruiseLine.id, name: initial.ship.cruiseLine.name }, ...cruiseLines];
  const regionOptions = regions.some((region) => region.id === initial.region.id)
    ? regions
    : [initial.region, ...regions];
  const eventOptions =
    initial.specialEvent && !events.some((event) => event.id === initial.specialEvent?.id)
      ? [initial.specialEvent, ...events]
      : events;

  function changeTitle(title: string) {
    const patch: Partial<GeneralDraft> = { title };
    if (!slugEdited) patch.slug = packageSlug(title);
    if (draft.metaTitle === defaultMetaTitle(draft.title))
      patch.metaTitle = defaultMetaTitle(title);
    update(patch);
  }

  function changeSummary(summary: string) {
    const patch: Partial<GeneralDraft> = { summary };
    if (draft.metaDescription === defaultMetaDescription(draft.summary)) {
      patch.metaDescription = defaultMetaDescription(summary);
    }
    update(patch);
  }

  /** HU-CRU-10 · criterio 2: al salir del campo se propone uno libre. */
  async function checkSlug() {
    setSlugNote(null);
    const slug = draft.slug.trim();
    if (!slug || slug === saved.slug) return;
    try {
      const result = await apiClient.get(
        `${ApiRoutes.adminPackageSlugCheck}?slug=${encodeURIComponent(slug)}&excludeId=${encodeURIComponent(detail.id)}`,
        { schema: slugCheckResponseSchema },
      );
      if (!result.available && result.suggestion) {
        update({ slug: result.suggestion });
        setSlugNote(copy.fields.slugTaken(result.suggestion));
      }
    } catch {
      // La API vuelve a verificar al guardar.
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched(true);
    if (Object.keys(errors).length > 0) return;
    setSaving(true);
    setError(null);
    try {
      const result = await apiClient.put(`${ApiRoutes.adminPackages}/${detail.id}/general`, {
        schema: packageDetailSchema,
        json: toGeneralRequest(draft, detail.updatedAt),
      });
      const next = toGeneralDraft(result);
      setDetail(result);
      setSaved(next);
      setDraft(next);
      setTouched(false);
      setStatus(copy.saved);
    } catch (caught) {
      setError(adminActionError(caught));
    } finally {
      setSaving(false);
    }
  }

  const badges = draft.badges;
  return (
    <form
      noValidate
      onSubmit={(event) => void submit(event)}
      className="flex max-w-3xl flex-col gap-5"
    >
      <section aria-labelledby="general-main" className={cardClass}>
        <h2 id="general-main" className="text-lg font-bold text-navy">
          {copy.sections.main}
        </h2>
        <CruiseLineShipFields
          idPrefix="general"
          cruiseLines={lineOptions}
          cruiseLineId={draft.cruiseLineId}
          shipId={draft.shipId}
          onCruiseLineChange={(cruiseLineId) => update({ cruiseLineId, shipId: '' })}
          onShipChange={(shipId) => update({ shipId })}
          currentShip={{
            id: initial.ship.id,
            name: initial.ship.name,
            cruiseLineId: initial.ship.cruiseLine.id,
          }}
          cruiseLineError={show('cruiseLineId')}
          shipError={show('shipId')}
        />
        <ShipPreviewCard shipId={draft.shipId} initial={initial.ship} />
        <AuthField
          id="general-title"
          label={copy.fields.title}
          value={draft.title}
          maxLength={PACKAGE_TITLE_MAX}
          onChange={(event) => changeTitle(event.target.value)}
          error={show('title')}
        />
        <p className="-mt-2 px-1 text-xs text-gray-600">
          {copy.fields.titleCount(draft.title.trim().length, PACKAGE_TITLE_MAX)}
        </p>
        <AuthField
          id="general-slug"
          label={copy.fields.slug}
          value={draft.slug}
          maxLength={PACKAGE_SLUG_MAX}
          onChange={(event) => {
            setSlugEdited(true);
            setSlugNote(null);
            update({ slug: event.target.value });
          }}
          onBlur={() => void checkSlug()}
          error={show('slug')}
        />
        <p role="status" className="-mt-2 px-1 text-xs text-gray-600">
          {slugNote ?? copy.fields.slugHint(draft.slug.trim())}
        </p>
        <SelectField
          id="general-region"
          label={copy.fields.region}
          options={regionOptions}
          value={draft.regionId}
          onChange={(event) => update({ regionId: event.target.value })}
          error={show('regionId')}
        />
        <PortPicker
          value={draft.port}
          onChange={(port) => update({ port })}
          canCreate={canCreatePort}
        />
        {show('port') ? (
          <p role="alert" className="-mt-2 px-1 text-xs text-danger">
            {show('port')}
          </p>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <AuthField
            id="general-nights"
            label={copy.fields.nights}
            inputMode="numeric"
            value={draft.durationNights}
            readOnly={fromItinerary}
            onChange={(event) => update({ durationNights: event.target.value })}
          />
          <AuthField
            id="general-days"
            label={copy.fields.days}
            inputMode="numeric"
            value={draft.durationDays}
            readOnly={fromItinerary}
            onChange={(event) => update({ durationDays: event.target.value })}
          />
        </div>
        <label className="flex items-start gap-2 px-1 text-sm text-navy">
          <input
            type="checkbox"
            checked={draft.durationIsManual}
            onChange={(event) => update({ durationIsManual: event.target.checked })}
            className="mt-1"
          />
          <span>
            <span className="font-bold">{copy.fields.durationManual}</span>
            <span className="block text-xs text-gray-600">{copy.fields.durationManualHint}</span>
          </span>
        </label>
        <p className={`-mt-2 px-1 text-xs ${show('duration') ? 'text-danger' : 'text-gray-600'}`}>
          {show('duration') ??
            `${fromItinerary ? copy.fields.durationFromItinerary : copy.fields.durationHint} ${copy.errors.nights(PACKAGE_NIGHTS.min, PACKAGE_NIGHTS.max)}`}
        </p>
      </section>

      <section aria-labelledby="general-content" className={cardClass}>
        <h2 id="general-content" className="text-lg font-bold text-navy">
          {copy.sections.content}
        </h2>
        <label className="flex flex-col gap-1 text-[11px] font-bold text-navy-light">
          {copy.fields.summary}
          <textarea
            value={draft.summary}
            rows={3}
            maxLength={PACKAGE_SUMMARY_MAX}
            onChange={(event) => changeSummary(event.target.value)}
            className={textAreaClass}
          />
        </label>
        <p className="-mt-2 px-1 text-xs text-gray-600">
          {copy.fields.summaryHint}{' '}
          {copy.fields.count(draft.summary.trim().length, PACKAGE_SUMMARY_MAX)}
        </p>
        <label className="flex flex-col gap-1 text-[11px] font-bold text-navy-light">
          {copy.fields.description}
          <textarea
            value={draft.description}
            rows={10}
            aria-invalid={Boolean(show('description'))}
            onChange={(event) => update({ description: event.target.value })}
            className={textAreaClass}
          />
        </label>
        <p
          className={`-mt-2 px-1 text-xs ${show('description') ? 'text-danger' : 'text-gray-600'}`}
        >
          {show('description') ?? copy.fields.descriptionHint}{' '}
          {copy.fields.count(draft.description.trim().length, PACKAGE_DESCRIPTION_MAX)}
        </p>
      </section>

      <section aria-labelledby="general-media" className={cardClass}>
        <h2 id="general-media" className="text-lg font-bold text-navy">
          {copy.sections.media}
        </h2>
        <MediaPicker
          profile="photo"
          label={copy.fields.cover}
          value={draft.cover}
          onChange={(cover) => update({ cover })}
          disabled={saving}
        />
        <p className="-mt-2 px-1 text-xs text-gray-600">{copy.fields.coverHint}</p>
        <MediaPicker
          profile="pdf"
          label={copy.fields.pdf}
          value={draft.pdf}
          onChange={(pdf) => update({ pdf })}
          disabled={saving}
        />
        <AuthField
          id="general-pdf-url"
          label={copy.fields.pdfUrl}
          inputMode="url"
          value={draft.pdfUrl}
          maxLength={PACKAGE_PDF_URL_MAX}
          onChange={(event) => update({ pdfUrl: event.target.value })}
          error={show('pdf') ? (draft.pdf ? fieldErrors.pdfBoth : fieldErrors.pdfUrl) : undefined}
        />
        <p className="-mt-2 px-1 text-xs text-gray-600">{copy.fields.pdfHint}</p>
      </section>

      <section aria-labelledby="general-extras" className={cardClass}>
        <h2 id="general-extras" className="text-lg font-bold text-navy">
          {copy.sections.extras}
        </h2>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-[11px] font-bold text-navy-light">
            {copy.fields.badges}
          </legend>
          <ol className="flex flex-col gap-2">
            {badges.map((badge, index) => {
              const n = index + 1;
              return (
                <li key={index} className="flex items-center gap-1">
                  <input
                    aria-label={copy.fields.badgeLabel(n)}
                    value={badge}
                    maxLength={PACKAGE_BADGE_LABEL_MAX}
                    onChange={(event) =>
                      update({
                        badges: badges.map((value, i) =>
                          i === index ? event.target.value : value,
                        ),
                      })
                    }
                    className={`flex-1 ${textAreaClass}`}
                  />
                  <button
                    type="button"
                    className={iconButton}
                    aria-label={copy.fields.badgeUp(n)}
                    disabled={index === 0}
                    onClick={() => update({ badges: moveItem(badges, index, index - 1) })}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    aria-label={copy.fields.badgeDown(n)}
                    disabled={index === badges.length - 1}
                    onClick={() => update({ badges: moveItem(badges, index, index + 1) })}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className={`${iconButton} text-danger`}
                    aria-label={copy.fields.badgeRemove(n)}
                    onClick={() => update({ badges: badges.filter((_, i) => i !== index) })}
                  >
                    ✕
                  </button>
                </li>
              );
            })}
          </ol>
          <p className={`px-1 text-xs ${show('badges') ? 'text-danger' : 'text-gray-600'}`}>
            {show('badges') ?? copy.fields.badgesHint(PACKAGE_BADGES_MAX, PACKAGE_BADGE_LABEL_MAX)}
          </p>
          <div>
            <button
              type="button"
              disabled={badges.length >= PACKAGE_BADGES_MAX}
              onClick={() => update({ badges: [...badges, ''] })}
              className="rounded-[var(--radius-field)] border border-navy px-4 py-2 text-sm text-navy hover:bg-bg-soft disabled:opacity-50"
            >
              {copy.fields.addBadge}
            </button>
          </div>
        </fieldset>
        <SelectField
          id="general-event"
          label={copy.fields.event}
          placeholder={copy.fields.noEvent}
          options={eventOptions}
          value={draft.specialEventId}
          onChange={(event) => update({ specialEventId: event.target.value })}
        />
      </section>

      <section aria-labelledby="general-seo" className={cardClass}>
        <h2 id="general-seo" className="text-lg font-bold text-navy">
          {copy.sections.seo}
        </h2>
        <p className="text-sm text-gray-600">{copy.fields.seoHint}</p>
        <AuthField
          id="general-meta-title"
          label={copy.fields.metaTitle}
          value={draft.metaTitle}
          maxLength={PACKAGE_META_TITLE_MAX}
          onChange={(event) => update({ metaTitle: event.target.value })}
          error={show('metaTitle')}
        />
        <p className="-mt-2 px-1 text-xs text-gray-600">
          {copy.fields.count(draft.metaTitle.trim().length, PACKAGE_META_TITLE_MAX)}
        </p>
        <label className="flex flex-col gap-1 text-[11px] font-bold text-navy-light">
          {copy.fields.metaDescription}
          <textarea
            value={draft.metaDescription}
            rows={2}
            maxLength={PACKAGE_META_DESCRIPTION_MAX}
            onChange={(event) => update({ metaDescription: event.target.value })}
            className={textAreaClass}
          />
        </label>
        <p className="-mt-2 px-1 text-xs text-gray-600">
          {copy.fields.count(draft.metaDescription.trim().length, PACKAGE_META_DESCRIPTION_MAX)}
        </p>
      </section>

      <section aria-labelledby="general-copied" className={cardClass}>
        <h2 id="general-copied" className="text-lg font-bold text-navy">
          {copy.sections.copied}
        </h2>
        <ul className="list-disc pl-5 text-sm text-navy">
          <li>
            {copy.copied.tips(detail.tips.prepaidPerNightUsd, detail.tips.onboardPerNightUsd)}
          </li>
          <li>{copy.copied.conditions(Boolean(detail.conditionsBody))}</li>
          <li>{copy.copied.tiers(detail.cancellationTiers.length)}</li>
          <li>{copy.copied.inclusions(detail.inclusions.length)}</li>
        </ul>
        <p className="text-xs text-gray-600">{copy.copied.note}</p>
      </section>

      {error ? (
        <p
          role="alert"
          className="rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          aria-busy={saving}
          className="rounded-[var(--radius-field)] bg-navy px-5 py-2 text-sm font-bold text-white hover:bg-navy-light disabled:cursor-wait disabled:opacity-60"
        >
          {saving ? copy.saving : copy.save}
        </button>
        <p role="status" className="text-sm text-gray-600">
          {status}
        </p>
      </div>
    </form>
  );
}
