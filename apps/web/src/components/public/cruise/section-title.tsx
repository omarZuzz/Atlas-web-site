import type { ReactNode } from 'react';

/** Título de sección de la ficha ("TÚ EXPERIENCIA DÍA A DÍA" en el Figma). */
export function SectionTitle({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="font-slab text-lg uppercase tracking-[0.04em] text-navy/60 md:text-xl">
      {children}
    </h2>
  );
}
