import Image from 'next/image';
import { servicesCopy } from '@/data/home-copy';
import { contact } from '@/data/public-layout';
import { CheckCircleIcon } from '../public-icons';
import { ServicesStickyBar } from './services-sticky-bar';

/**
 * Barra "Compra en línea" (Group 6 del Figma): sube sobre el final del hero. Cada servicio abre el
 * motor de reservas de Atlas en la misma pestaña (D-85). Al bajar, queda fija arriba (D-91).
 */
export function ServicesBar() {
  return (
    <div
      id="servicios"
      className="relative z-10 -mt-[132px] scroll-mt-40 bg-[linear-gradient(180deg,transparent_132px,var(--color-bg-soft)_132px)] px-[clamp(16px,4vw,40px)]"
    >
      <div className="mx-auto flex max-w-[1362px] flex-col items-center">
        <p className="optical-center -mb-px flex h-[50px] w-[546px] max-w-full items-center justify-center gap-3 rounded-t-lg bg-gold text-[15px] sm:text-xl">
          <strong className="font-black uppercase text-navy">{servicesCopy.tab.strong}</strong>
          <span className="text-black">{servicesCopy.tab.text}</span>
        </p>

        <div className="w-full rounded-services border-2 border-gold bg-navy px-5 pb-3 pt-5 text-white lg:px-11">
          <ul
            aria-label={servicesCopy.label}
            className="flex flex-wrap justify-center gap-x-6 gap-y-4 border-b-2 border-cyan/30 pb-3 sm:px-5 xl:flex-nowrap xl:justify-between xl:gap-4"
          >
            {servicesCopy.categories.map((category) => (
              <li key={category.label} className="w-[84px] shrink-0 xl:w-auto">
                <a
                  href={contact.bookingUrl}
                  className="group flex min-w-[53px] flex-col items-center gap-2"
                >
                  <span className="grid size-[53px] place-items-center rounded-full border-[3px] border-navy/50 bg-gray-200/50 transition group-hover:bg-gold">
                    <Image
                      src={category.icon}
                      alt=""
                      width={53}
                      height={53}
                      // El ícono mide lo mismo que el círculo (53 px) y el borde de 3 px deja 47
                      // por dentro: sin el margen negativo quedaría corrido a la derecha y abajo.
                      className="-m-[3px] max-w-none"
                    />
                  </span>
                  <span className="optical-center whitespace-nowrap text-sm font-semibold leading-6">
                    {category.label}
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <ul className="flex flex-col items-center gap-1.5 pt-2 text-xs lg:flex-row lg:justify-center lg:gap-7">
            <li className="flex items-center gap-2">
              <CheckCircleIcon className="size-[18px] shrink-0 text-cyan" />
              <span className="optical-center">
                {servicesCopy.assurances.confirmation}{' '}
                <strong className="font-black">{contact.bookingDomain}</strong>
              </span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircleIcon className="size-[18px] shrink-0 text-cyan" />
              <span className="optical-center">{servicesCopy.assurances.blocks}</span>
            </li>
          </ul>
        </div>
      </div>
      <ServicesStickyBar targetId="servicios" />
    </div>
  );
}
