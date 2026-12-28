'use client';

import { useEffect, useState, type RefObject } from 'react';
import { bookingBarCopy, contact } from '@/data/public-layout';
import { ArrowRightIcon } from './public-icons';

/**
 * D-92 · Franja fija de compra en línea: aparece cuando la barra superior del header sale de la
 * pantalla al bajar. Mide 44 px (`h-11`): la barra fija de servicios del inicio va justo debajo
 * (`top-11`, D-91). Toda la franja lleva al motor de reservas (misma pestaña, D-85).
 */
export function BookingTopBar({ targetRef }: { targetRef: RefObject<HTMLElement | null> }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const target = targetRef.current;
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(!!entry && !entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [targetRef]);

  return (
    <a
      href={contact.bookingUrl}
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      className={`group fixed inset-x-0 top-0 z-50 flex h-11 items-center justify-center gap-3 bg-gradient-gold px-4 text-navy shadow-lg transition-transform duration-300 motion-reduce:transition-none ${
        visible ? 'translate-y-0' : '-translate-y-full'
      }`}
    >
      <span className="optical-center text-xs font-black uppercase sm:text-sm">
        <span className="sm:hidden">{bookingBarCopy.short}</span>
        <span className="max-sm:hidden">{bookingBarCopy.title}</span>
      </span>
      <span className="optical-center inline-flex h-7 shrink-0 items-center gap-1.5 rounded-pill bg-navy px-3 text-xs font-bold text-white transition group-hover:bg-navy-light sm:px-4">
        {bookingBarCopy.cta}
        <ArrowRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5" />
      </span>
    </a>
  );
}
