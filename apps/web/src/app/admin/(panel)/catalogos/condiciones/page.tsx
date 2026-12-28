import type { Metadata } from 'next';
import {
  ApiRoutes,
  generalConditionTemplateResponseSchema,
  type ConditionTemplate,
} from '@atlas/shared';
import { AdminAlert, AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { ConditionTemplateForm } from '@/components/admin/conditions/condition-template-form';
import { catalogCopy, conditionTemplateCopy as copy } from '@/data/catalog-copy';
import { adminApiGet } from '@/lib/admin-api';
import { adminLoadError } from '@/lib/admin-errors';

export const metadata: Metadata = { title: copy.metaTitle };

/** HU-CRU-08 · D-44: la única plantilla general de condiciones. */
export default async function ConditionTemplatePage() {
  let template: ConditionTemplate | null = null;
  let loaded = false;
  let message: string | null = null;
  try {
    template = (
      await adminApiGet(ApiRoutes.adminConditionTemplate, generalConditionTemplateResponseSchema)
    ).data;
    loaded = true;
  } catch (error) {
    message = adminLoadError(error);
  }

  return (
    <section className="flex max-w-6xl flex-col gap-6">
      <AdminPageHeader eyebrow={catalogCopy.hub.eyebrow} title={copy.title} intro={copy.intro} />
      {!loaded ? (
        <AdminAlert>{message}</AdminAlert>
      ) : (
        <>
          {template ? null : (
            <p
              role="status"
              className="rounded-card border-l-4 border-gold bg-white px-5 py-4 text-sm text-navy shadow-card"
            >
              {copy.missing}
            </p>
          )}
          <ConditionTemplateForm initial={template} />
        </>
      )}
    </section>
  );
}
