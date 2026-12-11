'use client';

import { useEffect, useState } from 'react';
import {
  ApiRoutes,
  HIGHLIGHT_CAROUSEL_MIN,
  HIGHLIGHT_DESCRIPTION_MAX,
  HIGHLIGHT_TITLE_MAX,
  PACKAGE_HIGHLIGHTS_MAX,
  highlightCardListResponseSchema,
  highlightCardSchema,
  type HighlightCard,
  type MediaFile,
  type PackageDetail,
} from '@atlas/shared';
import { AuthField } from '@/components/admin/auth/auth-field';
import { MediaThumb } from '@/components/admin/catalog/media-thumb';
import { moveItem } from '@/components/admin/catalog/sortable-state';
import { MediaPicker } from '@/components/admin/media/media-picker';
import { packageCopy } from '@/data/package-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient } from '@/lib/api-client';
import { highlightsNotice, sameHighlights, toHighlightsRequest } from './package-content-state';
import {
  StepFooter,
  cardClass,
  iconButtonClass,
  saveButtonClass,
  secondaryButtonClass,
  useStepSave,
} from './use-step-save';

const copy = packageCopy.highlights;

interface CardForm {
  /** `null` = tarjeta nueva. */
  id: string | null;
  image: MediaFile | null;
  title: string;
  description: string;
  isLibrary: boolean;
  usageCount: number;
}

const emptyForm = (): CardForm => ({
  id: null,
  image: null,
  title: '',
  description: '',
  isLibrary: false,
  usageCount: 0,
});

const formErrors = (form: CardForm): string[] => [
  ...(form.image ? [] : [copy.cardErrors.image]),
  ...(!form.title.trim() || form.title.trim().length > HIGHLIGHT_TITLE_MAX
    ? [copy.cardErrors.title(HIGHLIGHT_TITLE_MAX)]
    : []),
  ...(form.description.trim().length > HIGHLIGHT_DESCRIPTION_MAX
    ? [copy.cardErrors.description(HIGHLIGHT_DESCRIPTION_MAX)]
    : []),
];

/** Paso 6 · Lo mejor del viaje (HU-CRU-20): hasta 10 tarjetas, en su orden. */
export function PackageHighlightsSection({
  detail,
  onSaved,
  onDirtyChange,
}: {
  detail: PackageDetail;
  onSaved: (next: PackageDetail) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const [saved, setSaved] = useState(detail.highlights);
  const [cards, setCards] = useState(detail.highlights);
  const [form, setForm] = useState<CardForm | null>(null);
  const [formTouched, setFormTouched] = useState(false);
  const [formBusy, setFormBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [library, setLibrary] = useState<HighlightCard[] | null>(null);
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const { saving, status, error, save, clearStatus } = useStepSave(detail.id);

  const dirty = !sameHighlights(cards, saved);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      apiClient
        .get(ApiRoutes.adminHighlightCards, {
          schema: highlightCardListResponseSchema,
          query: { search: search.trim() || undefined },
        })
        .then((result) => {
          if (active) {
            setLibrary(result.data);
            setLibraryError(null);
          }
        })
        .catch((caught: unknown) => {
          if (active) setLibraryError(adminActionError(caught));
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search]);

  const notice = highlightsNotice(cards);
  const change = (next: HighlightCard[]) => {
    clearStatus();
    setCards(next);
  };

  async function submitCard() {
    if (!form) return;
    setFormTouched(true);
    if (formErrors(form).length > 0 || !form.image) return;
    setFormBusy(true);
    setFormError(null);
    const json = {
      mediaId: form.image.id,
      title: form.title.trim(),
      description: form.description.trim() || null,
      isLibrary: form.isLibrary,
    };
    try {
      const card = form.id
        ? await apiClient.put(`${ApiRoutes.adminHighlightCards}/${form.id}`, {
            schema: highlightCardSchema,
            json,
          })
        : await apiClient.post(ApiRoutes.adminHighlightCards, {
            schema: highlightCardSchema,
            json,
          });
      change(form.id ? cards.map((row) => (row.id === card.id ? card : row)) : [...cards, card]);
      if (form.id) setSaved((current) => current.map((row) => (row.id === card.id ? card : row)));
      setForm(null);
      setFormTouched(false);
    } catch (caught) {
      setFormError(adminActionError(caught));
    } finally {
      setFormBusy(false);
    }
  }

  async function submit() {
    setTouched(true);
    if (notice === 'tooMany') return;
    const next = await save('highlights', toHighlightsRequest(cards, detail.updatedAt), copy.saved);
    if (!next) return;
    setSaved(next.highlights);
    setCards(next.highlights);
    setTouched(false);
    onSaved(next);
  }

  const issues = form && formTouched ? formErrors(form) : [];
  const inPackage = new Set(cards.map((card) => card.id));

  return (
    <section aria-labelledby="highlights-title" className={cardClass}>
      <h2 id="highlights-title" className="text-lg font-bold text-navy">
        {copy.title}
      </h2>
      <p className="text-sm text-gray-600">{copy.intro}</p>

      {cards.length === 0 ? (
        <p className="text-sm text-gray-600">{copy.empty}</p>
      ) : (
        <ol className="grid gap-3 sm:grid-cols-2">
          {cards.map((card, index) => (
            <li key={card.id} className="flex gap-3 rounded-card border border-bg-soft p-3">
              <MediaThumb media={card.image} alt="" />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="font-bold text-navy">{card.title}</span>
                {card.description ? (
                  <span className="text-xs text-gray-600">{card.description}</span>
                ) : null}
                {card.isLibrary ? (
                  <span className="text-xs text-navy-light">{copy.libraryBadge}</span>
                ) : null}
              </div>
              <div className="flex flex-col items-end gap-1">
                <div className="flex">
                  <button
                    type="button"
                    aria-label={copy.up(card.title)}
                    disabled={index === 0}
                    onClick={() => change(moveItem(cards, index, index - 1))}
                    className={iconButtonClass}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={copy.down(card.title)}
                    disabled={index === cards.length - 1}
                    onClick={() => change(moveItem(cards, index, index + 1))}
                    className={iconButtonClass}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    aria-label={copy.remove(card.title)}
                    onClick={() => change(cards.filter((row) => row.id !== card.id))}
                    className={iconButtonClass}
                  >
                    ✕
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFormTouched(false);
                    setFormError(null);
                    setForm({
                      id: card.id,
                      image: card.image,
                      title: card.title,
                      description: card.description ?? '',
                      isLibrary: card.isLibrary,
                      usageCount: card.usageCount,
                    });
                  }}
                  className="text-xs font-bold text-navy underline"
                  aria-label={copy.edit(card.title)}
                >
                  ✎
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
      {notice === 'noCarousel' ? (
        <p className="rounded-[var(--radius-field)] bg-bg-soft px-3 py-2 text-sm text-navy">
          {copy.noCarousel(HIGHLIGHT_CAROUSEL_MIN)}
        </p>
      ) : null}
      {notice === 'tooMany' && touched ? (
        <p role="alert" className="text-sm text-danger">
          {copy.tooMany(PACKAGE_HIGHLIGHTS_MAX)}
        </p>
      ) : null}

      {form ? (
        <fieldset className="flex flex-col gap-3 rounded-card border border-bg-soft p-4">
          <legend className="px-1 font-bold text-navy">
            {form.id ? copy.editCard(form.title) : copy.newCard}
          </legend>
          {form.id && form.isLibrary && form.usageCount > 1 ? (
            <p className="rounded-[var(--radius-field)] bg-bg-soft px-3 py-2 text-sm text-navy">
              {copy.sharedWarning(form.usageCount)}
            </p>
          ) : null}
          <MediaPicker
            profile="square"
            label={copy.image}
            value={form.image}
            onChange={(image) => setForm({ ...form, image })}
          />
          <AuthField
            id="highlight-title"
            label={copy.cardTitle}
            maxLength={HIGHLIGHT_TITLE_MAX}
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
          />
          <AuthField
            id="highlight-description"
            label={copy.cardDescription}
            maxLength={HIGHLIGHT_DESCRIPTION_MAX}
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
          />
          <label className="flex items-start gap-2 text-sm text-navy">
            <input
              type="checkbox"
              checked={form.isLibrary}
              onChange={(event) => setForm({ ...form, isLibrary: event.target.checked })}
              className="mt-1"
            />
            <span>
              <span className="font-bold">{copy.isLibrary}</span>
              <span className="block text-xs text-gray-600">{copy.isLibraryHint}</span>
            </span>
          </label>
          {issues.length > 0 ? (
            <ul role="alert" className="list-disc pl-5 text-xs text-danger">
              {issues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          ) : null}
          {formError ? (
            <p role="alert" className="text-sm text-danger">
              {formError}
            </p>
          ) : null}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={formBusy}
              aria-busy={formBusy}
              onClick={() => void submitCard()}
              className={saveButtonClass}
            >
              {form.id ? copy.updateCard : copy.createCard}
            </button>
            <button type="button" onClick={() => setForm(null)} className={secondaryButtonClass}>
              {copy.cancel}
            </button>
          </div>
        </fieldset>
      ) : (
        <div>
          <button
            type="button"
            disabled={cards.length >= PACKAGE_HIGHLIGHTS_MAX}
            onClick={() => {
              setFormTouched(false);
              setFormError(null);
              setForm(emptyForm());
            }}
            className={secondaryButtonClass}
          >
            {copy.newCard}
          </button>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <h3 className="font-bold text-navy">{copy.library}</h3>
        <AuthField
          id="highlight-library-search"
          label={copy.librarySearch}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {libraryError ? (
          <p role="alert" className="text-sm text-danger">
            {libraryError}
          </p>
        ) : library === null ? (
          <p className="text-sm text-gray-600">{copy.libraryLoading}</p>
        ) : library.length === 0 ? (
          <p className="text-sm text-gray-600">{copy.libraryEmpty}</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {library.map((card) => (
              <li key={card.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="text-navy">{card.title}</span>
                <button
                  type="button"
                  disabled={inPackage.has(card.id) || cards.length >= PACKAGE_HIGHLIGHTS_MAX}
                  onClick={() => change([...cards, card])}
                  className={secondaryButtonClass}
                  aria-label={copy.add(card.title)}
                >
                  {inPackage.has(card.id) ? copy.added : '+'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <StepFooter
        saving={saving}
        status={status}
        error={error}
        label={copy.save}
        savingLabel={packageCopy.saving}
        onSave={() => void submit()}
      />
    </section>
  );
}
