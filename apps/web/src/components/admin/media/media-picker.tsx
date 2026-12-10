'use client';

import Image from 'next/image';
import { useId, useRef, useState } from 'react';
import {
  ApiRoutes,
  mediaFileSchema,
  mediaListResponseSchema,
  type MediaFile,
  type MediaListResponse,
  type MediaProfile,
} from '@atlas/shared';
import { mediaCopy as copy } from '@/data/media-copy';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { mediaUrl } from '@/lib/media-url';
import { acceptFor, checkBeforeUpload, hintFor, isImage } from './media-picker-state';

const PAGE_SIZE = 12;

const errorMessage = (error: unknown): string => {
  if (!(error instanceof ApiClientError)) return copy.errors.generic;
  if (error.status === 0) return copy.errors.network;
  if (error.status === 403) return copy.errors.forbidden;
  // 400, 409, 413 y 422 traen un mensaje pensado para el usuario.
  if ([400, 409, 413, 422].includes(error.status)) return error.userMessage;
  return copy.errors.generic;
};

function Preview({ media, className }: { media: MediaFile; className: string }) {
  if (!isImage(media.mimeType)) {
    return (
      <span
        className={`${className} grid place-items-center bg-navy-50 text-xs font-bold text-navy`}
      >
        {copy.pdfBadge}
      </span>
    );
  }
  return (
    // Vienen de la API (otro origen); `images.unoptimized` evita procesarlas en cPanel.
    <Image
      src={mediaUrl(media.url)}
      alt={media.altText ?? ''}
      width={media.width ?? 96}
      height={media.height ?? 96}
      className={`${className} object-contain`}
    />
  );
}

export interface MediaPickerProps {
  /** Uso del archivo: fija tipos, peso y dimensiones (D-20). */
  profile: MediaProfile;
  /** Nombre visible del campo, p. ej. «Logo de la naviera». */
  label: string;
  value: MediaFile | null;
  onChange: (media: MediaFile | null) => void;
  disabled?: boolean;
}

/**
 * HU-CRU-50 · Selector de archivo para los formularios del panel: sube uno nuevo o elige uno de
 * la biblioteca, muestra la miniatura y permite editar el texto alternativo. Avisa antes de subir
 * si el archivo no cumple el perfil; la API valida de nuevo por contenido.
 */
export function MediaPicker({
  profile,
  label,
  value,
  onChange,
  disabled = false,
}: MediaPickerProps) {
  const id = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [altText, setAltText] = useState(value?.altText ?? '');
  const [library, setLibrary] = useState<MediaListResponse | null>(null);
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [loadingLibrary, setLoadingLibrary] = useState(false);

  const select = (media: MediaFile | null) => {
    setAltText(media?.altText ?? '');
    onChange(media);
  };

  async function upload(file: File) {
    setError(null);
    setStatus('');
    const problem = checkBeforeUpload(profile, file);
    if (problem) {
      setError(problem);
      return;
    }
    const form = new FormData();
    form.append('profile', profile);
    form.append('file', file);
    setBusy(true);
    try {
      const media = await apiClient.post(ApiRoutes.adminMedia, {
        schema: mediaFileSchema,
        formData: form,
      });
      select(media);
      setStatus(copy.uploaded(media.originalName ?? file.name));
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  async function saveAltText() {
    if (!value || (value.altText ?? '') === altText.trim()) return;
    setError(null);
    try {
      const media = await apiClient.patch(`${ApiRoutes.adminMedia}/${value.id}`, {
        schema: mediaFileSchema,
        json: { altText: altText.trim() || null },
      });
      onChange(media);
      setStatus(copy.altTextSaved);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  async function loadLibrary(page: number, term = search) {
    setLoadingLibrary(true);
    setLibraryError(null);
    try {
      setLibrary(
        await apiClient.get(ApiRoutes.adminMedia, {
          schema: mediaListResponseSchema,
          query: { profile, page, pageSize: PAGE_SIZE, search: term.trim() || undefined },
          cache: 'no-store',
        }),
      );
    } catch (caught) {
      setLibraryError(errorMessage(caught));
    } finally {
      setLoadingLibrary(false);
    }
  }

  const openLibrary = () => {
    dialog.current?.showModal();
    void loadLibrary(1);
  };

  const buttonClass =
    'rounded-[var(--radius-field)] border border-navy px-4 py-2 text-sm font-bold text-navy transition hover:bg-navy-50 disabled:cursor-not-allowed disabled:opacity-60';

  return (
    <fieldset className="flex flex-col gap-3" disabled={disabled} aria-describedby={`${id}-hint`}>
      <legend className="text-sm font-bold text-navy">{label}</legend>
      <p id={`${id}-hint`} className="text-xs text-gray-600">
        {hintFor(profile)}
      </p>

      <div className="flex flex-wrap items-center gap-4">
        {value ? (
          <Preview
            media={value}
            className="size-24 rounded-[var(--radius-field)] border border-gray-200"
          />
        ) : (
          <span className="grid size-24 place-items-center rounded-[var(--radius-field)] border border-dashed border-gray-400 px-2 text-center text-xs text-gray-600">
            {copy.empty}
          </span>
        )}

        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInput}
            id={`${id}-file`}
            type="file"
            accept={acceptFor(profile)}
            className="sr-only"
            tabIndex={-1}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void upload(file);
            }}
          />
          <button
            type="button"
            className={buttonClass}
            disabled={busy}
            aria-busy={busy}
            onClick={() => fileInput.current?.click()}
          >
            {busy ? copy.uploading : value ? copy.replace : copy.upload}
          </button>
          <button type="button" className={buttonClass} disabled={busy} onClick={openLibrary}>
            {copy.chooseFromLibrary}
          </button>
          {value ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                select(null);
                setStatus('');
              }}
              className="rounded-[var(--radius-field)] px-4 py-2 text-sm text-danger transition hover:bg-danger-soft disabled:opacity-60"
            >
              {copy.remove}
            </button>
          ) : null}
        </div>
      </div>

      {value && !isImage(value.mimeType) ? (
        <a
          href={mediaUrl(value.url)}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-bold text-navy underline"
        >
          {copy.pdfLink}
        </a>
      ) : null}

      {value && isImage(value.mimeType) ? (
        <label className="flex flex-col gap-1 text-sm text-navy">
          {copy.altText}
          <input
            type="text"
            value={altText}
            maxLength={255}
            onChange={(event) => setAltText(event.target.value)}
            onBlur={() => void saveAltText()}
            className="rounded-[var(--radius-field)] border border-gray-200 px-3 py-2 text-navy"
            aria-describedby={`${id}-alt-hint`}
          />
          <span id={`${id}-alt-hint`} className="text-xs text-gray-600">
            {copy.altTextHint}
          </span>
        </label>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {error}
        </p>
      ) : null}
      <p role="status" className={status ? 'text-sm text-navy' : 'sr-only'}>
        {status}
      </p>

      <dialog
        ref={dialog}
        aria-labelledby={`${id}-library-title`}
        className="m-auto w-[min(56rem,calc(100vw-2rem))] rounded-card bg-white p-6 shadow-panel backdrop:bg-navy/40"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id={`${id}-library-title`} className="text-lg font-bold text-navy">
            {copy.library.title}
          </h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="rounded-[var(--radius-field)] px-3 py-1 text-sm text-gray-600 hover:bg-bg-soft"
          >
            {copy.library.close}
          </button>
        </div>

        {/* Sin <form>: el selector vive dentro de los formularios del panel (no se anidan). */}
        <div className="mt-4 flex gap-2" role="search">
          <label className="sr-only" htmlFor={`${id}-search`}>
            {copy.library.search}
          </label>
          <input
            id={`${id}-search`}
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return;
              event.preventDefault();
              void loadLibrary(1);
            }}
            placeholder={copy.library.search}
            className="flex-1 rounded-[var(--radius-field)] border border-gray-200 px-3 py-2 text-sm text-navy"
          />
          <button type="button" className={buttonClass} onClick={() => void loadLibrary(1)}>
            {copy.library.searchButton}
          </button>
        </div>

        {libraryError ? (
          <p
            role="alert"
            className="mt-4 rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger"
          >
            {libraryError}
          </p>
        ) : null}

        <div aria-busy={loadingLibrary} className="mt-4 min-h-40">
          {loadingLibrary ? (
            <p className="text-sm text-gray-600">{copy.library.loading}</p>
          ) : library && library.data.length === 0 ? (
            <p className="text-sm text-gray-600">{copy.library.empty}</p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {library?.data.map((media) => {
                const name = media.originalName ?? copy.library.untitled;
                return (
                  <li key={media.id}>
                    <button
                      type="button"
                      aria-label={copy.library.select(name)}
                      aria-pressed={value?.id === media.id}
                      onClick={() => {
                        select(media);
                        setStatus('');
                        dialog.current?.close();
                      }}
                      className="flex w-full flex-col gap-2 rounded-[var(--radius-field)] border border-gray-200 p-2 text-left transition hover:border-navy aria-pressed:border-navy aria-pressed:bg-navy-50"
                    >
                      <Preview
                        media={media}
                        className="aspect-square w-full rounded-[var(--radius-field)]"
                      />
                      <span className="truncate text-xs text-navy">{name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {library && library.meta.totalPages > 1 ? (
          <nav
            className="mt-4 flex items-center justify-between text-sm"
            aria-label={copy.library.title}
          >
            <button
              type="button"
              className={buttonClass}
              disabled={loadingLibrary || library.meta.page <= 1}
              onClick={() => void loadLibrary(library.meta.page - 1)}
            >
              {copy.library.previous}
            </button>
            <span className="text-gray-600">
              {copy.library.page(library.meta.page, library.meta.totalPages)}
            </span>
            <button
              type="button"
              className={buttonClass}
              disabled={loadingLibrary || library.meta.page >= library.meta.totalPages}
              onClick={() => void loadLibrary(library.meta.page + 1)}
            >
              {copy.library.next}
            </button>
          </nav>
        ) : null}
      </dialog>
    </fieldset>
  );
}
