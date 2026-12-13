import Image from 'next/image';
import { signatureCopy } from '@/data/home-copy';

/** Franja dorada + banner "Atlas Signature" y los tres pilares. */
export function SignatureBanner() {
  return (
    <>
      <section
        aria-label={signatureCopy.label}
        className="relative isolate h-[300px] overflow-hidden border-t-[24px] border-gold md:h-[417px]"
      >
        <Image src={signatureCopy.image} alt="" fill sizes="100vw" className="-z-10 object-cover" />
        <div className="site-container relative h-full">
          <p
            aria-hidden
            className="absolute left-[clamp(16px,4vw,40px)] top-8 h-[329px] w-[713px] origin-top-left scale-[0.55] md:top-11 md:scale-100"
          >
            <span className="absolute left-[220px] top-0 font-serif text-[170px] font-bold leading-[1.16] text-navy">
              {signatureCopy.atlas}
            </span>
            <span className="absolute left-0 top-[83px] font-script text-[218px] leading-[1.12] text-gold">
              {signatureCopy.signature}
            </span>
          </p>
        </div>
      </section>

      <div id="nosotros" className="scroll-mt-40 bg-bg-soft pb-16 pt-10">
        <ul className="site-container grid gap-8 lg:grid-cols-3 lg:gap-16 2xl:gap-28">
          {signatureCopy.pillars.map((pillar, i) => (
            <li key={pillar.title} className="border-l-[3px] border-gray-200 pl-7">
              <p className="font-serif text-4xl font-bold leading-tight text-gold md:text-5xl">
                {signatureCopy.pillar(i + 1)}
              </p>
              <h3 className="text-2xl font-bold leading-snug text-navy md:text-3xl">
                {pillar.title}
              </h3>
              <p className="mt-1.5 max-w-[352px] text-lg leading-[30px]">{pillar.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
