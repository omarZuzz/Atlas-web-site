import Image from 'next/image';
import Link from 'next/link';
import { contact, footerColumns, footerCopy, type LayoutLink } from '@/data/public-layout';

/** Footer del Figma: marca, tres columnas de enlaces y barra legal. */
export function SiteFooter() {
  return (
    <footer id="contacto" className="bg-navy text-white">
      <div className="site-container grid gap-10 pb-16 pt-11 md:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr] xl:gap-6">
        <div className="md:col-span-2 xl:col-span-1 xl:pl-6">
          <Image
            src="/icons/logo-atlas-footer.svg"
            alt={footerCopy.logoAlt}
            width={191}
            height={149}
            className="h-auto w-[150px] xl:ml-12 xl:w-[191px]"
          />
          <p className="mt-8 max-w-[347px] text-lg leading-7 text-gray-200 xl:text-xl">
            {footerCopy.about}
          </p>
        </div>

        {footerColumns.map((column) => (
          <nav key={column.title} aria-label={column.title} className="xl:pt-7">
            <h2 className="mb-6 text-xl font-black leading-9 text-gold">{column.title}</h2>
            <ul className="flex flex-col gap-3">
              {column.links.map((link) => (
                <li key={link.label}>
                  <FooterLink link={link} />
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="bg-navy-light/90">
        <div className="site-container flex min-h-[122px] flex-col items-center justify-center gap-4 border-t-2 border-white/40 py-6 text-center font-extralight text-gray-200 md:flex-row md:justify-between md:text-left md:text-xl">
          <p>{footerCopy.legal(new Date().getFullYear())}</p>
          <p>
            {footerCopy.connectedWith}{' '}
            <a
              href={contact.bookingUrl}
              target="_blank"
              rel="noreferrer"
              className="text-gold underline"
            >
              {contact.bookingDomain}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterLink({ link }: { link: LayoutLink }) {
  const classes = 'text-lg font-light leading-7';
  if (!link.href) return <span className={classes}>{link.label}</span>;
  return (
    <Link href={link.href} className={`${classes} transition-colors hover:text-gold-bright`}>
      {link.label}
    </Link>
  );
}
