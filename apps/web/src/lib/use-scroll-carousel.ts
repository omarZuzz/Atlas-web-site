'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Carrusel con scroll nativo y `scroll-snap`: devuelve la ref del carril, avanzar o retroceder
 * un elemento, si hay más a cada lado y el avance (0 a 1) para la barra de progreso.
 */
export function useScrollCarousel<T extends HTMLElement = HTMLDivElement>(deps: unknown = null) {
  const trackRef = useRef<T>(null);
  const [state, setState] = useState({ canPrev: false, canNext: false, progress: 0 });

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setState({
      canPrev: el.scrollLeft > 2,
      canNext: el.scrollLeft < max - 2,
      progress: max > 0 ? el.scrollLeft / max : 0,
    });
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollTo({ left: 0 });
    update();
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [update, deps]);

  const scrollByItem = (direction: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const first = el.firstElementChild;
    const gap = Number.parseFloat(getComputedStyle(el).columnGap) || 0;
    const step = first instanceof HTMLElement ? first.offsetWidth + gap : el.clientWidth * 0.8;
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  return { trackRef, ...state, prev: () => scrollByItem(-1), next: () => scrollByItem(1) };
}
