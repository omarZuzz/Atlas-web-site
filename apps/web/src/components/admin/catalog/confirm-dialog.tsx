'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** Diálogo modal nativo (`<dialog>`): foco atrapado y Escape para cerrar. */
export function ConfirmDialog({
  open,
  title,
  children,
  onClose,
  actions,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  actions: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="confirm-dialog-title"
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-card bg-white p-6 text-navy shadow-panel backdrop:bg-navy-deep/50"
    >
      <h2 id="confirm-dialog-title" className="text-lg font-bold">
        {title}
      </h2>
      <div className="mt-2 text-sm text-gray-600">{children}</div>
      <div className="mt-5 flex flex-wrap justify-end gap-2">{actions}</div>
    </dialog>
  );
}
