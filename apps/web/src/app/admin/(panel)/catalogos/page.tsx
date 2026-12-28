import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { catalogCopy, catalogSections } from '@/data/catalog-copy';

const copy = catalogCopy.hub;

export const metadata: Metadata = { title: copy.metaTitle };

/** Índice de los catálogos (EP-CRU-01). Cada pantalla la protege la API con `catalogs.manage`. */
export default function CatalogsPage() {
  return (
    <section className="flex max-w-5xl flex-col gap-8">
      <AdminPageHeader eyebrow={copy.eyebrow} title={copy.title} intro={copy.intro} />
      <ul className="grid gap-4 sm:grid-cols-2">
        {catalogSections.map((section) => (
          <li key={section.href}>
            <Link
              href={section.href}
              className="flex h-full flex-col gap-1 rounded-card bg-white p-6 shadow-card transition hover:shadow-panel"
            >
              <span className="text-lg font-bold text-navy">{section.title}</span>
              <span className="text-sm text-gray-600">{section.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
