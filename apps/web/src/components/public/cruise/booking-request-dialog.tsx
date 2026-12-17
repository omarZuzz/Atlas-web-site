'use client';

import {
  ApiRoutes,
  BOOKING_DOCUMENTS,
  BOOKING_PASSENGERS,
  BOOKING_TRAVELER_TYPES,
  bookableCabins,
  bookingRequestCreatedSchema,
  countryName,
  maxMinors,
  type BookingDocuments,
  type BookingRequestInput,
  type BookingTravelerType,
  type PublicPackageDetail,
} from '@atlas/shared';
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  bookingDocumentLabels,
  bookingFormCopy as copy,
  bookingTravelerLabels,
} from '@/data/booking-request-copy';
import { ApiClientError, apiClient } from '@/lib/api-client';
import { formatLongDate } from '@/lib/format';

type Departure = PublicPackageDetail['departures'][number];
type FieldErrors = Partial<
  Record<'cabin' | 'documents' | 'traveler' | 'fullName' | 'email' | 'phone' | 'consent', string>
>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const range = (from: number, to: number) =>
  Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index);

const labelClass = 'mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-navy';
const fieldClass =
  'h-12 w-full rounded-tile border border-gray-200 bg-white px-4 text-base text-navy focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/20 aria-[invalid=true]:border-danger';

const submitError = (error: unknown): string => {
  if (!(error instanceof ApiClientError)) return copy.errors.generic;
  if (error.status === 0) return copy.errors.network;
  if (error.status === 429) return copy.errors.rateLimit;
  if (error.status === 400 || error.status === 422) return error.userMessage;
  return copy.errors.generic;
};

/**
 * D-93 · "Reservar" de una salida abre esta ventana: la persona deja sus datos y el equipo
 * comercial la contacta. En el celular ocupa toda la pantalla.
 */
export function BookingRequestDialog({
  detail,
  departure,
  onClose,
}: {
  detail: PublicPackageDetail;
  /** null: la ventana está cerrada. */
  departure: Departure | null;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const formId = useId();
  const open = departure !== null;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    // La página de atrás no se desplaza mientras la ventana está abierta.
    document.documentElement.classList.toggle('overflow-hidden', open);
    return () => document.documentElement.classList.remove('overflow-hidden');
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={titleId}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(36rem,calc(100%-2rem))] overflow-y-auto rounded-card bg-white p-0 text-navy shadow-panel backdrop:bg-navy-deep/60 max-sm:h-dvh max-sm:max-h-dvh max-sm:w-full max-sm:max-w-full max-sm:rounded-none"
    >
      {departure && (
        <BookingForm
          key={departure.id}
          detail={detail}
          departure={departure}
          titleId={titleId}
          formId={formId}
          onClose={() => ref.current?.close()}
        />
      )}
    </dialog>
  );
}

function BookingForm({
  detail,
  departure,
  titleId,
  formId,
  onClose,
}: {
  detail: PublicPackageDetail;
  departure: Departure;
  titleId: string;
  formId: string;
  onClose: () => void;
}) {
  const cabins = bookableCabins(detail.cabinCategories, detail.fares, departure.id);
  const [cabinId, setCabinId] = useState(cabins[0]?.id ?? '');
  const [adults, setAdults] = useState(2);
  const [minors, setMinors] = useState(0);
  const [documents, setDocuments] = useState<BookingDocuments | ''>('');
  const [traveler, setTraveler] = useState<BookingTravelerType | ''>('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const port = `${detail.departurePort.name}, ${countryName(detail.departurePort.countryCode)}`;

  const validate = (): FieldErrors => {
    const found: FieldErrors = {};
    if (cabins.length > 0 && !cabinId) found.cabin = copy.errors.cabin;
    if (!documents) found.documents = copy.errors.documents;
    if (!traveler) found.traveler = copy.errors.traveler;
    if (fullName.trim().length < 3) found.fullName = copy.errors.fullName;
    if (!EMAIL.test(email.trim())) found.email = copy.errors.email;
    if (phone.replace(/\D/g, '').length < 7) found.phone = copy.errors.phone;
    if (!consent) found.consent = copy.errors.consent;
    return found;
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    setFailure(null);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`${formId}-${first}`)?.focus();
      return;
    }
    const body: BookingRequestInput = {
      packageSlug: detail.slug,
      departureId: departure.id,
      cabinCategoryId: cabins.length > 0 ? cabinId : null,
      adults,
      minors,
      documents: documents as BookingDocuments,
      travelerType: traveler as BookingTravelerType,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      consent: true,
      ...(website ? { website } : {}),
    };
    setBusy(true);
    try {
      await apiClient.post(ApiRoutes.publicBookingRequests, {
        schema: bookingRequestCreatedSchema,
        json: body,
      });
      setSentTo(fullName.trim().split(/\s+/)[0] ?? fullName.trim());
    } catch (error) {
      setFailure(submitError(error));
    } finally {
      setBusy(false);
    }
  }

  const header = (
    <div className="flex items-start justify-between gap-4">
      <div>
        <span aria-hidden className="block h-1 w-14 rounded-pill bg-gold-bright" />
        <h2 id={titleId} className="mt-5 text-2xl font-bold text-navy">
          {sentTo ? copy.successTitle : copy.title}
        </h2>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label={copy.close}
        className="-mr-2 grid size-10 shrink-0 place-items-center rounded-full text-2xl leading-none text-navy hover:bg-navy-50"
      >
        <span aria-hidden>×</span>
      </button>
    </div>
  );

  if (sentTo) {
    return (
      <div className="p-6 sm:p-8" role="status">
        {header}
        <p className="mt-3 text-base text-gray-600">{copy.successBody(sentTo)}</p>
        <button
          type="button"
          onClick={onClose}
          className="mt-8 h-14 w-full rounded-tile bg-navy-light text-sm font-bold uppercase tracking-[0.18em] text-white hover:bg-navy"
        >
          {copy.successClose}
        </button>
      </div>
    );
  }

  const error = (field: keyof FieldErrors): ReactNode =>
    errors[field] ? (
      <p id={`${formId}-${field}-error`} className="mt-1.5 text-sm text-danger">
        {errors[field]}
      </p>
    ) : null;
  const invalid = (field: keyof FieldErrors) => ({
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${formId}-${field}-error` : undefined,
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5 p-6 sm:p-8">
      {header}
      <p className="-mt-3 text-base text-gray-600">{copy.intro}</p>

      <div className="rounded-tile bg-navy-50 p-5">
        <p className="font-bold text-navy">{formatLongDate(departure.departureDate)}</p>
        <p className="mt-1 text-sm text-gray-600">{copy.summary(port, detail.durationNights)}</p>
      </div>

      <div>
        <label htmlFor={`${formId}-cabin`} className={labelClass}>
          {copy.cabin}
        </label>
        {cabins.length > 0 ? (
          <select
            id={`${formId}-cabin`}
            value={cabinId}
            onChange={(event) => setCabinId(event.target.value)}
            className={fieldClass}
            {...invalid('cabin')}
          >
            {cabins.map((cabin) => (
              <option key={cabin.id} value={cabin.id}>
                {cabin.name}
              </option>
            ))}
          </select>
        ) : (
          <p id={`${formId}-cabin`} className={`${fieldClass} flex items-center text-gray-600`}>
            {copy.cabinPending}
          </p>
        )}
        {error('cabin')}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor={`${formId}-adults`} className={labelClass}>
            {copy.adults}
          </label>
          <select
            id={`${formId}-adults`}
            value={adults}
            onChange={(event) => {
              const next = Number(event.target.value);
              setAdults(next);
              setMinors((current) => Math.min(current, maxMinors(next)));
            }}
            className={fieldClass}
          >
            {range(BOOKING_PASSENGERS.adultsMin, BOOKING_PASSENGERS.adultsMax).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${formId}-minors`} className={labelClass}>
            {copy.minors}
          </label>
          <select
            id={`${formId}-minors`}
            value={minors}
            onChange={(event) => setMinors(Number(event.target.value))}
            className={fieldClass}
          >
            {range(0, maxMinors(adults)).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor={`${formId}-documents`} className={labelClass}>
          {copy.documents}
        </label>
        <select
          id={`${formId}-documents`}
          value={documents}
          onChange={(event) => setDocuments(event.target.value as BookingDocuments)}
          className={fieldClass}
          {...invalid('documents')}
        >
          <option value="" disabled>
            {copy.choose}
          </option>
          {BOOKING_DOCUMENTS.map((value) => (
            <option key={value} value={value}>
              {bookingDocumentLabels[value]}
            </option>
          ))}
        </select>
        {error('documents') ?? <p className="mt-1.5 text-xs text-gray-600">{copy.documentsHint}</p>}
      </div>

      <div>
        <label htmlFor={`${formId}-traveler`} className={labelClass}>
          {copy.traveler}
        </label>
        <select
          id={`${formId}-traveler`}
          value={traveler}
          onChange={(event) => setTraveler(event.target.value as BookingTravelerType)}
          className={fieldClass}
          {...invalid('traveler')}
        >
          <option value="" disabled>
            {copy.choose}
          </option>
          {BOOKING_TRAVELER_TYPES.map((value) => (
            <option key={value} value={value}>
              {bookingTravelerLabels[value]}
            </option>
          ))}
        </select>
        {error('traveler')}
      </div>

      <div>
        <label htmlFor={`${formId}-fullName`} className={labelClass}>
          {copy.fullName}
        </label>
        <input
          id={`${formId}-fullName`}
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          autoComplete="name"
          maxLength={120}
          className={fieldClass}
          {...invalid('fullName')}
        />
        {error('fullName')}
      </div>

      <div>
        <label htmlFor={`${formId}-email`} className={labelClass}>
          {copy.email}
        </label>
        <input
          id={`${formId}-email`}
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          maxLength={191}
          className={fieldClass}
          {...invalid('email')}
        />
        {error('email')}
      </div>

      <div>
        <label htmlFor={`${formId}-phone`} className={labelClass}>
          {copy.phone}
        </label>
        <input
          id={`${formId}-phone`}
          type="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          autoComplete="tel"
          maxLength={40}
          className={fieldClass}
          {...invalid('phone')}
        />
        {error('phone')}
      </div>

      {/* Trampa para bots: invisible para las personas. */}
      <div aria-hidden className="sr-only">
        <label>
          Web
          <input
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
          />
        </label>
      </div>

      <div>
        <div className="flex items-start gap-3">
          <input
            id={`${formId}-consent`}
            type="checkbox"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            className="mt-1 size-5 shrink-0 accent-navy"
            {...invalid('consent')}
          />
          <label htmlFor={`${formId}-consent`} className="text-base text-navy">
            {copy.consent}{' '}
            {copy.privacyUrl ? (
              <a
                href={copy.privacyUrl}
                target="_blank"
                rel="noreferrer"
                className="font-bold text-navy-light underline"
              >
                {copy.consentLink}
              </a>
            ) : (
              <span title={copy.privacyPending} className="font-bold text-navy-light underline">
                {copy.consentLink}
              </span>
            )}
          </label>
        </div>
        {error('consent')}
      </div>

      {failure && (
        <p role="alert" className="rounded-tile bg-danger-soft p-3 text-sm text-danger">
          {failure}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="h-14 w-full rounded-tile bg-navy-light text-sm font-bold uppercase tracking-[0.18em] text-white transition hover:bg-navy disabled:opacity-60"
      >
        {busy ? copy.sending : copy.submit}
      </button>
      <p className="text-center text-sm text-gray-600">{copy.footer}</p>
    </form>
  );
}
