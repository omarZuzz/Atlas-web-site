'use client';

import type { PublicPackageFilters } from '@atlas/shared';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { contact, headerCopy, headerNav, socialLinks } from '@/data/public-layout';
import { BookingTopBar } from './booking-top-bar';
import { MegaMenu } from './mega-menu';
import { SearchIcon } from './public-icons';

/**
 * Header sobre la foto de cabecera (frames "index pc" y "Ficha de producto" del Figma). En el
 * inicio la barra superior anuncia Palace Resort y el botón es "Cotizar viaje"; en las páginas
 * internas dice "Cotiza tu viaje a un solo clic", suma el buscador y el botón es "Asesor".
 * "Destinos" abre el menú con las regiones y meses que vienen de la API.
 */
export function SiteHeader({ filters }: { filters: PublicPackageFilters | null }) {
  const isHome = usePathname() === '/';
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const topBarRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const navId = useId();

  useEffect(() => {
    if (!menuOpen && !mobileOpen) return;
    const close = () => {
      setMenuOpen(false);
      setMobileOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    const onClick = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) close();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [menuOpen, mobileOpen]);

  const cta = isHome ? headerCopy.homeCta : headerCopy.pageCta;
  const ctaClasses = `inline-flex h-[37px] items-center rounded-field px-5 text-sm font-black uppercase text-navy ${isHome ? 'bg-gradient-cta' : 'bg-gold-bright'}`;

  return (
    <header
      ref={headerRef}
      className={`absolute inset-x-0 top-0 z-50 text-white ${menuOpen ? 'bg-navy' : ''}`}
    >
      <div className="site-container">
        <BookingTopBar targetRef={topBarRef} />
        {/* Barra superior */}
        <div
          ref={topBarRef}
          className="mt-4 grid h-10 grid-cols-[1fr_auto_1fr] items-center rounded-panel bg-glass px-6 backdrop-blur-[2px] max-lg:grid-cols-[1fr_auto]"
        >
          <ul className="flex gap-4 max-lg:hidden">
            {socialLinks.map((social) => (
              <li key={social.name}>
                {social.href ? (
                  <a href={social.href} aria-label={social.name} target="_blank" rel="noreferrer">
                    <Image src={social.icon} alt="" width={24} height={24} />
                  </a>
                ) : (
                  <Image src={social.icon} alt={social.name} width={24} height={24} />
                )}
              </li>
            ))}
          </ul>

          {isHome ? (
            <p className="flex items-center gap-4 whitespace-nowrap text-base font-black max-lg:text-sm max-md:hidden">
              <Image src="/icons/icon-badge-check.svg" alt="" width={24} height={24} />
              <span className="optical-center">
                {headerCopy.announcement.before}{' '}
                <strong className="text-gold-bright">{headerCopy.announcement.brand}</strong>
              </span>
            </p>
          ) : (
            <p className="optical-center whitespace-nowrap text-base font-black uppercase max-md:hidden">
              {headerCopy.quickQuote.before}{' '}
              <span className="text-gold-bright">{headerCopy.quickQuote.highlight}</span>
            </p>
          )}

          <div className="flex justify-end gap-6 text-sm max-md:col-span-2 max-md:justify-center">
            <a href={contact.phoneHref} className="inline-flex items-center gap-2">
              <Image src="/icons/icon-headset.svg" alt="" width={24} height={24} />
              <span className="optical-center">{contact.phone}</span>
            </a>
            {/* TODO(contenido): registro de clientes (club de viajeros). */}
            <span className="inline-flex items-center gap-2">
              <Image src="/icons/icon-user.svg" alt="" width={24} height={24} />
              <span className="optical-center">{headerCopy.register}</span>
            </span>
          </div>
        </div>

        {/* Navegación principal */}
        <div className="flex h-[90px] items-center justify-between gap-8 border-b border-white">
          <Link href="/" aria-label={headerCopy.homeLabel} className="ml-2 shrink-0">
            <Image
              src="/icons/logo-atlas-travel.svg"
              alt={headerCopy.logoAlt}
              width={307}
              height={40}
              priority
              className="h-auto w-[180px] md:w-[240px] xl:w-[307px]"
            />
          </Link>

          {!isHome && (
            <Link
              href="/buscar"
              className="ml-auto flex w-full max-w-[260px] items-center justify-between border-b border-white/70 pb-1 text-sm text-white/80 hover:text-white max-xl:hidden"
            >
              <span className="optical-center">{headerCopy.search}</span>
              <SearchIcon className="size-5" />
            </Link>
          )}

          <nav
            id={navId}
            aria-label={headerCopy.navLabel}
            className={`${mobileOpen ? 'block' : 'hidden'} max-lg:absolute max-lg:inset-x-0 max-lg:top-[146px] max-lg:bg-navy max-lg:px-6 max-lg:py-6 lg:block`}
          >
            <ul className="flex gap-3 max-lg:flex-col max-lg:gap-4">
              {headerNav.map((item) => (
                <li key={item.label}>
                  {item.href ? (
                    <Link
                      href={item.href}
                      className="nav-link"
                      onClick={() => setMobileOpen(false)}
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className="nav-link"
                      aria-expanded={menuOpen}
                      aria-controls={menuId}
                      onClick={() => setMenuOpen((open) => !open)}
                    >
                      {item.label}
                    </button>
                  )}
                </li>
              ))}
              {/* En el celular el botón del header no cabe: va dentro del menú. */}
              <li className="sm:hidden">
                <a href={cta.href} className={ctaClasses}>
                  <span className="pt-[0.25em]">{cta.label}</span>
                </a>
              </li>
            </ul>
          </nav>

          <div className="flex items-center gap-6 xl:gap-16">
            {isHome && (
              <Link href="/buscar" aria-label={headerCopy.searchLabel} className="grid">
                <SearchIcon className="size-5" />
              </Link>
            )}
            <a href={cta.href} className={`${ctaClasses} max-sm:hidden`}>
              <span className="pt-[0.25em]">{cta.label}</span>
            </a>
            <button
              type="button"
              className="inline-flex flex-col gap-[5px] p-2 lg:hidden"
              aria-label={mobileOpen ? headerCopy.closeMenu : headerCopy.openMenu}
              aria-expanded={mobileOpen}
              aria-controls={navId}
              onClick={() => setMobileOpen((open) => !open)}
            >
              <span className="h-0.5 w-6 rounded-sm bg-white" />
              <span className="h-0.5 w-6 rounded-sm bg-white" />
              <span className="h-0.5 w-6 rounded-sm bg-white" />
            </button>
          </div>
        </div>
      </div>

      <MegaMenu
        id={menuId}
        open={menuOpen}
        filters={filters}
        onNavigate={() => {
          setMenuOpen(false);
          setMobileOpen(false);
        }}
      />
    </header>
  );
}
