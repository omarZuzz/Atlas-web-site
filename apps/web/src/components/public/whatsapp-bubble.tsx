import Image from 'next/image';
import { contact } from '@/data/public-layout';

/** D-95 · Burbuja flotante de WhatsApp, abajo a la izquierda en todas las páginas del sitio. */
export function WhatsAppBubble() {
  return (
    <a
      href={contact.whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={contact.whatsappLabel}
      title={contact.whatsappLabel}
      className="fixed bottom-5 left-5 z-40 grid size-14 place-items-center rounded-full bg-whatsapp shadow-lift transition-transform hover:scale-105 focus-visible:outline-offset-4 md:bottom-6 md:left-6 md:size-16"
    >
      <Image src="/icons/whatsapp.svg" alt="" width={32} height={32} className="size-8 md:size-9" />
    </a>
  );
}
