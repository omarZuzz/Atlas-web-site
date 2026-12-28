import Image from 'next/image';
import { certificationsCopy } from '@/data/home-copy';

/** "Nuestras alianzas y certificaciones" sobre navy profundo. */
export function Certifications() {
  return (
    <section
      aria-labelledby="cert-title"
      className="flex items-center bg-navy-deep py-16 text-white lg:min-h-[551px]"
    >
      <div className="mx-auto grid w-full max-w-[1720px] items-center gap-10 px-[clamp(16px,4vw,40px)] lg:grid-cols-[1fr_auto]">
        <div>
          <h2
            id="cert-title"
            className="font-serif text-[clamp(40px,4.4vw,84px)] font-bold leading-[1.04]"
          >
            <span className="text-gold">{certificationsCopy.titleGold}</span>{' '}
            {certificationsCopy.titleRest}
          </h2>
          <p className="mt-6 max-w-[738px] text-lg leading-8 md:text-xl">
            {certificationsCopy.text}
          </p>
        </div>
        <ul className="flex flex-wrap items-center gap-9 lg:mr-24">
          {certificationsCopy.logos.map((logo) => (
            <li key={logo.src}>
              <Image src={logo.src} alt={logo.alt} width={logo.width} height={logo.height} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
