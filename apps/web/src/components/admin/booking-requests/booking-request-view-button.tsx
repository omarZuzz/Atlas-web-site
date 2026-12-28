'use client';

import {
  ApiRoutes,
  BOOKING_REQUEST_STATUSES,
  bookingRequestSchema,
  type BookingRequestItem,
  type BookingRequestStatus,
} from '@atlas/shared';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {
  bookingAdminCopy,
  bookingDocumentLabels,
  bookingTravelerLabels,
  passengersLabel,
} from '@/data/booking-request-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient } from '@/lib/api-client';
import { whatsappHref } from '@/lib/booking-request-query';
import { formatCalendarDate, formatDateTime } from '@/lib/format';

const copy = bookingAdminCopy.dialog;

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-2 sm:grid-cols-[11rem_1fr] sm:gap-4">
      <dt className="text-xs font-bold uppercase tracking-wide text-gray-600">{label}</dt>
      <dd className="text-navy">{children}</dd>
    </div>
  );
}

/** D-93 · "Ver solicitud": la solicitud completa y, con `bookings.manage`, el cambio de estado. */
export function BookingRequestViewButton({
  request,
  canManage,
}: {
  request: BookingRequestItem;
  canManage: boolean;
}) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const statusId = useId();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<BookingRequestStatus>(request.status);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  async function saveStatus() {
    setBusy(true);
    setMessage(null);
    try {
      await apiClient.patch(
        `${ApiRoutes.adminBookingRequests}/${encodeURIComponent(request.id)}/status`,
        { schema: bookingRequestSchema, json: { status } },
      );
      setMessage({ kind: 'ok', text: copy.saved });
      router.refresh();
    } catch (error) {
      setMessage({ kind: 'error', text: adminActionError(error) });
    } finally {
      setBusy(false);
    }
  }

  const whatsapp = whatsappHref(request.phone);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setStatus(request.status);
          setMessage(null);
          setOpen(true);
        }}
        aria-haspopup="dialog"
        aria-label={bookingAdminCopy.viewLabel(request.fullName)}
        className="whitespace-nowrap rounded-[var(--radius-field)] border border-navy px-3 py-1.5 text-sm font-bold text-navy transition hover:bg-navy-50"
      >
        {bookingAdminCopy.view}
      </button>

      <dialog
        ref={ref}
        onClose={() => setOpen(false)}
        aria-labelledby={titleId}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[min(40rem,calc(100%-2rem))] overflow-y-auto rounded-card bg-white p-6 text-left text-navy shadow-panel backdrop:bg-navy-deep/50"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="text-xl font-bold">
              {copy.title}
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              {copy.received(formatDateTime(request.createdAt))}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={copy.close}
            className="-mr-2 grid size-9 place-items-center rounded-full text-2xl leading-none hover:bg-navy-50"
          >
            <span aria-hidden>×</span>
          </button>
        </div>

        <h3 className="mt-6 text-sm font-bold uppercase tracking-wide text-gold-deep">
          {copy.person}
        </h3>
        <dl className="mt-2 divide-y divide-gray-200/70 text-sm">
          <Row label={copy.fullName}>{request.fullName}</Row>
          <Row label={copy.email}>
            <a href={`mailto:${request.email}`} className="underline">
              {request.email}
            </a>
          </Row>
          <Row label={copy.phone}>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <a href={`tel:${request.phone.replace(/[^\d+]/g, '')}`} className="underline">
                {request.phone}
              </a>
              {whatsapp && (
                <a href={whatsapp} target="_blank" rel="noreferrer" className="font-bold underline">
                  {copy.whatsapp}
                </a>
              )}
            </span>
          </Row>
          <Row label={copy.traveler}>{bookingTravelerLabels[request.travelerType]}</Row>
          <Row label={copy.documents}>{bookingDocumentLabels[request.documents]}</Row>
          <Row label={copy.consent}>{formatDateTime(request.consentAt)}</Row>
        </dl>

        <h3 className="mt-6 text-sm font-bold uppercase tracking-wide text-gold-deep">
          {copy.trip}
        </h3>
        <dl className="mt-2 divide-y divide-gray-200/70 text-sm">
          <Row label={copy.package}>
            <span className="flex flex-col gap-1">
              <span className="font-bold">{request.packageTitle}</span>
              {request.packageId ? (
                <a
                  href={`/cruceros/${encodeURIComponent(request.packageSlug)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-fit text-navy-light underline"
                >
                  {copy.openPackage}
                </a>
              ) : (
                <span className="text-gray-600">{copy.packageDeleted}</span>
              )}
            </span>
          </Row>
          <Row label={copy.departure}>
            {copy.departureRange(
              formatCalendarDate(request.departureDate),
              formatCalendarDate(request.returnDate),
            )}
          </Row>
          <Row label={copy.port}>{request.departurePort}</Row>
          <Row label={copy.nights}>{request.nights}</Row>
          <Row label={copy.cabin}>{request.cabinName ?? copy.cabinPending}</Row>
          <Row label={copy.passengers}>{passengersLabel(request.adults, request.minors)}</Row>
        </dl>

        <div className="mt-6 flex flex-wrap items-end gap-3 border-t border-gray-200 pt-5">
          <div className="flex flex-col gap-1">
            <label htmlFor={statusId} className="text-xs font-bold uppercase tracking-wide">
              {copy.status}
            </label>
            <select
              id={statusId}
              value={status}
              disabled={!canManage || busy}
              onChange={(event) => setStatus(event.target.value as BookingRequestStatus)}
              className="h-10 rounded-[var(--radius-field)] border border-gray-200 bg-white px-3 text-sm disabled:opacity-70"
            >
              {BOOKING_REQUEST_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {bookingAdminCopy.statuses[value]}
                </option>
              ))}
            </select>
          </div>
          {canManage && (
            <button
              type="button"
              onClick={saveStatus}
              disabled={busy || status === request.status}
              className="h-10 rounded-[var(--radius-field)] bg-navy px-5 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-50"
            >
              {busy ? copy.saving : copy.saveStatus}
            </button>
          )}
          {message && (
            <p
              role={message.kind === 'error' ? 'alert' : 'status'}
              className={`text-sm ${message.kind === 'error' ? 'text-danger' : 'text-gray-600'}`}
            >
              {message.text}
            </p>
          )}
        </div>
      </dialog>
    </>
  );
}
