'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { servicesCopy } from '@/data/home-copy';
import { contact } from '@/data/public-layout';

/**
 * Versión fija de "Compra en línea" (D-91): aparece debajo de la franja de reservas (D-92)
 * cuando la barra del inicio sale de la pantalla al bajar y se va cuando vuelve a verse. En PC
 * ocupa todo el ancho con el título a la izquierda; en pantallas angostas el título va en una
 * franja dorada y los servicios se deslizan.
 */
export function ServicesStickyBar({ targetId }: { targetId: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => {
      // Solo cuando la barra quedó por encima de la pantalla (no cuando aún no se llega a ella).
      setVisible(!!entry && !entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [targetId]);

  return (
    <nav
      aria-label={servicesCopy.label}
      aria-hidden={!visible}
      inert={!visible}
      className={`fixed inset-x-0 top-11 z-40 border-b-2 border-gold bg-navy text-white shadow-lg transition-transform duration-300 motion-reduce:transition-none ${
        visible ? 'translate-y-0' : '-translate-y-[calc(100%+2.75rem)]'
      }`}
    >
      <div className="flex flex-col xl:flex-row xl:items-center">
        <p className="optical-center flex h-8 shrink-0 items-center justify-center gap-2 bg-gold px-4 text-xs sm:text-sm xl:h-auto xl:self-stretch xl:px-6">
          <strong className="font-black uppercase text-navy">{servicesCopy.tab.strong}</strong>
          <span className="whitespace-nowrap text-black">{servicesCopy.tab.text}</span>
        </p>

        <ul className="flex snap-x gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none] xl:flex-1 xl:justify-between xl:overflow-visible xl:px-6">
          {servicesCopy.categories.map((category) => (
            <li key={category.label} className="shrink-0 snap-start">
              <a
                href={contact.bookingUrl}
                className="group flex w-[72px] flex-col items-center gap-1 rounded-tile py-1 xl:w-auto xl:px-2"
              >
                <span className="grid size-9 place-items-center rounded-full border-2 border-navy/50 bg-gray-200/50 transition group-hover:bg-gold">
                  <Image
                    src={category.icon}
                    alt=""
                    width={36}
                    height={36}
                    className="-m-[2px] max-w-none"
                  />
                </span>
                <span className="optical-center whitespace-nowrap text-xs font-semibold">
                  {category.label}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
