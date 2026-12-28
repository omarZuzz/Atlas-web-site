'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { heroCopy } from '@/data/home-copy';
import { HERO_AUTOPLAY_SECONDS, type HeroSlide } from '@/data/hero-slides';
import { heroSlideHref, wrapIndex } from '@/lib/hero-slides';
import { PauseIcon, PlayIcon, PlusIcon } from '../public-icons';
import { CarouselArrow } from './carousel-arrow';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

const subscribeReducedMotion = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/** `true` si el visitante pidió menos animaciones: el carrusel no avanza solo. */
const useReducedMotion = () =>
  useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );

/**
 * Tamaño del título según su palabra más larga, para que nunca se corte a la mitad: la columna es
 * un contenedor (`@container`) y cada letra de Bona Nova en mayúscula ocupa ~0,8 em.
 */
const titleSize = (title: string) => {
  const longest = Math.max(...title.split(/\s+/).map((word) => word.length), 1);
  return `min(154px, ${(100 / (longest * 0.8)).toFixed(2)}cqw)`;
};

/** Foto del banner: horizontal en computador y, si existe, vertical en celular. */
function SlideImage({
  slide,
  active,
  first,
}: {
  slide: HeroSlide;
  active: boolean;
  first: boolean;
}) {
  return (
    <picture>
      {slide.image.mobile && <source media="(max-width: 767px)" srcSet={slide.image.mobile} />}
      {/* <picture> para la versión de celular; next/image no elige imagen por ancho. */}
      <img
        src={slide.image.desktop}
        alt=""
        fetchPriority={first ? 'high' : 'auto'}
        className={`absolute inset-0 -z-20 size-full object-cover transition-opacity duration-700 motion-reduce:transition-none ${active ? 'opacity-100' : 'opacity-0'}`}
      />
    </picture>
  );
}

/**
 * Hero del inicio (D-84): carrusel de banners definidos en `src/data/hero-slides.ts`. Cada botón
 * lleva al buscador filtrado o a la ficha de un crucero. "Destinos estrella" son las miniaturas
 * de los banners. Avanza solo cada pocos segundos, salvo con el puntero o el foco encima, con la
 * pausa activada o si el visitante prefiere menos animaciones.
 */
export function Hero({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const reducedMotion = useReducedMotion();
  const trackRef = useRef<HTMLUListElement>(null);

  const total = slides.length;
  const slide = slides[index];
  const several = total > 1;
  const playing = several && !paused && !hovered && !reducedMotion;
  const position = several ? index / (total - 1) : 0;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(
      () => setIndex((current) => wrapIndex(current + 1, total)),
      HERO_AUTOPLAY_SECONDS * 1000,
    );
    return () => window.clearTimeout(timer);
  }, [playing, index, total]);

  // Deja la miniatura activa a la vista sin mover la página (scrollIntoView sí la movería).
  useEffect(() => {
    const track = trackRef.current;
    const thumb = track?.children[index];
    if (!track || !(thumb instanceof HTMLElement)) return;
    track.scrollTo({ left: thumb.offsetLeft - track.offsetLeft, behavior: 'smooth' });
  }, [index]);

  if (!slide) return null;
  const go = (step: number) => setIndex((current) => wrapIndex(current + step, total));

  return (
    <section
      aria-roledescription="carrusel"
      aria-label={heroCopy.carouselLabel}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHovered(false);
      }}
      className="relative isolate overflow-hidden text-white md:min-h-[907px]"
    >
      {slides.map((item, i) => (
        <SlideImage key={item.id} slide={item} active={i === index} first={i === 0} />
      ))}
      <div aria-hidden className="absolute inset-0 -z-10 bg-navy/25" />
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[338px] bg-gradient-hero-top" />

      <div className="site-container grid gap-10 pb-[190px] pt-[190px] xl:grid-cols-[1fr_790px] xl:pt-[200px]">
        <div
          aria-roledescription="diapositiva"
          aria-label={heroCopy.slideLabel(index + 1, total)}
          aria-live={playing ? 'off' : 'polite'}
          className="@container min-w-0"
        >
          <p className="optical-center text-xl font-bold uppercase text-shadow-photo md:text-[27px]">
            {slide.eyebrow}
          </p>
          <h1
            className="mt-4 font-serif font-bold uppercase leading-[0.885] text-shadow-hero"
            style={{ fontSize: titleSize(slide.title) }}
          >
            {slide.title}
          </h1>
          <span aria-hidden className="mt-8 block h-[7px] w-[182px] bg-gold-bright" />
          <Link
            href={heroSlideHref(slide.cta.link)}
            className="mt-8 inline-flex h-[47px] items-center gap-2 rounded-pill bg-gold px-6 text-lg font-black text-white transition hover:brightness-110"
          >
            <span className="optical-center">{slide.cta.label}</span>
            <PlusIcon className="size-3" />
          </Link>
        </div>

        {several && (
          <div className="min-w-0 xl:pt-[150px]">
            <h2 className="optical-center mb-4 text-2xl font-black uppercase text-shadow-photo md:text-[33px]">
              {heroCopy.starsTitle}
            </h2>
            <ul
              ref={trackRef}
              aria-label={heroCopy.starsLabel}
              className="scroll-track relative -m-1 grid auto-cols-[150px] grid-flow-col gap-2.5 p-1 sm:auto-cols-[190px]"
            >
              {slides.map((item, i) => (
                <li key={item.id} className="snap-start">
                  <button
                    type="button"
                    aria-pressed={i === index}
                    aria-label={heroCopy.selectSlide(item.title)}
                    onClick={() => setIndex(i)}
                    className={`relative flex h-[212px] w-full items-end overflow-hidden rounded-card bg-navy p-3 text-left shadow-card transition-transform hover:-translate-y-1 sm:h-[269px] ${i === index ? 'outline outline-[3px] -outline-offset-[3px] outline-gold' : ''}`}
                  >
                    <Image
                      src={item.image.mobile ?? item.image.desktop}
                      alt=""
                      fill
                      sizes="190px"
                      className="object-cover"
                    />
                    <span className="relative font-condensed text-2xl font-bold uppercase leading-none text-shadow-photo">
                      {item.title}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex items-center gap-3 pl-2">
              <CarouselArrow direction="prev" variant="ghost" onClick={() => go(-1)} />
              <CarouselArrow direction="next" variant="ghost" onClick={() => go(1)} />
              <button
                type="button"
                onClick={() => setPaused((value) => !value)}
                aria-label={paused ? heroCopy.play : heroCopy.pause}
                className="inline-grid size-[34px] shrink-0 place-items-center rounded-full border-2 border-gray-200 text-white transition-transform hover:scale-105 hover:bg-white/15"
              >
                {paused ? <PlayIcon className="size-4" /> : <PauseIcon className="size-4" />}
              </button>
              <div aria-hidden className="relative ml-5 h-px max-w-[574px] flex-1 bg-white">
                <span
                  className="absolute -top-[3px] h-1.5 w-6 bg-gold-bright transition-[left]"
                  style={{ left: `calc(${position} * (100% - 24px))` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
