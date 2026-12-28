'use client';

import Image from 'next/image';
import { type FormEvent, useState } from 'react';
import { newsletterCopy } from '@/data/home-copy';
import { contact } from '@/data/public-layout';
import { PlusIcon } from '../public-icons';

const inputClasses =
  'optical-center h-[70px] min-w-0 rounded-2xl border border-gray-200 bg-white px-6 text-lg text-navy placeholder:text-gray-400 md:text-xl';

/**
 * "Club privado de viajeros Atlas". Todavía no hay dónde guardar suscriptores (D-80): el formulario
 * valida y avisa cómo recibir las ofertas, sin enviar datos a ninguna parte.
 */
export function Newsletter() {
  const [submitted, setSubmitted] = useState(false);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
  };

  return (
    <section id="registro" aria-labelledby="club-title" className="bg-white py-16">
      <div className="mx-auto max-w-[1720px] px-[clamp(16px,4vw,40px)]">
        <div className="grid overflow-hidden rounded-club bg-bg-soft shadow-soft lg:grid-cols-[40%_1fr] 2xl:grid-cols-[694px_1fr]">
          <div className="relative h-[280px] lg:h-auto lg:min-h-[702px]">
            <Image
              src={newsletterCopy.image}
              alt=""
              fill
              sizes="(min-width: 1024px) 694px, 100vw"
              className="object-cover"
            />
          </div>

          <div className="px-6 py-10 md:px-10 lg:py-14 lg:pl-7 lg:pr-16">
            <p className="text-lg font-bold uppercase leading-relaxed text-gold-deep md:text-xl">
              {newsletterCopy.eyebrow}
            </p>
            <h2
              id="club-title"
              className="mt-6 font-serif text-[clamp(40px,4.4vw,84px)] font-bold leading-[1.05] text-navy"
            >
              {newsletterCopy.title}
            </h2>
            <p className="mt-6 max-w-[814px] text-lg leading-8 md:text-xl">
              {newsletterCopy.text.before}
              <strong className="font-bold">{newsletterCopy.text.brand}</strong>
              {newsletterCopy.text.after}
            </p>

            {submitted ? (
              <p role="status" className="mt-8 text-lg font-bold text-navy md:text-xl">
                {newsletterCopy.pending(contact.phone)}
              </p>
            ) : (
              <form
                onSubmit={onSubmit}
                className="mt-7 grid gap-4 md:grid-cols-2 md:gap-x-4 md:gap-y-12"
              >
                <label className="sr-only" htmlFor="club-name">
                  {newsletterCopy.name}
                </label>
                <input
                  id="club-name"
                  name="name"
                  required
                  autoComplete="name"
                  placeholder={newsletterCopy.name}
                  className={inputClasses}
                />
                <label className="sr-only" htmlFor="club-email">
                  {newsletterCopy.email}
                </label>
                <input
                  id="club-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder={newsletterCopy.email}
                  className={inputClasses}
                />
                <div className="flex flex-col items-stretch gap-6 md:col-span-2 md:flex-row md:items-center md:justify-between">
                  <label className="flex max-w-[560px] cursor-pointer items-center gap-5 text-lg leading-8 md:text-xl">
                    <input
                      type="checkbox"
                      name="consent"
                      required
                      className="size-7 shrink-0 accent-navy"
                    />
                    <span>{newsletterCopy.consent}</span>
                  </label>
                  <button
                    type="submit"
                    className="inline-flex h-[75px] min-w-[279px] shrink-0 items-center justify-center gap-2 rounded-pill bg-navy px-8 text-lg font-black text-white transition hover:brightness-110"
                  >
                    <span className="optical-center">{newsletterCopy.submit}</span>
                    <PlusIcon className="size-3" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
