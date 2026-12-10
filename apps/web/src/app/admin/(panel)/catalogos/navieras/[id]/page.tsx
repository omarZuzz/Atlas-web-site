import type { Metadata } from 'next';
import {
  ApiRoutes,
  cancellationPolicyListResponseSchema,
  cruiseLineInclusionsResponseSchema,
  cruiseLineSchema,
  inclusionItemOptionsResponseSchema,
  type CancellationPolicy,
  type CruiseLine,
  type CruiseLineInclusion,
  type InclusionItem,
} from '@atlas/shared';
import { AdminAlert, AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { CancellationPoliciesEditor } from '@/components/admin/cruise-lines/cancellation-policies-editor';
import { CruiseLineForm } from '@/components/admin/cruise-lines/cruise-line-form';
import { CruiseLineInclusionsEditor } from '@/components/admin/inclusions/cruise-line-inclusions-editor';
import { catalogCopy, cruiseLinesCopy as copy } from '@/data/catalog-copy';
import { adminApiGet } from '@/lib/admin-api';
import { adminLoadError } from '@/lib/admin-errors';

export const metadata: Metadata = { title: copy.metaTitle };

/** HU-CRU-01: ficha de la naviera con sus políticas de cancelación e ítems habituales (D-35). */
export default async function EditCruiseLinePage({ params }: { params: Promise<{ id: string }> }) {
  const id = encodeURIComponent((await params).id);
  let line: CruiseLine | null = null;
  let policies: CancellationPolicy[] = [];
  let inclusions: CruiseLineInclusion[] = [];
  let activeItems: InclusionItem[] = [];
  let message: string | null = null;
  try {
    const [lineResult, policyResult, inclusionResult, itemResult] = await Promise.all([
      adminApiGet(`${ApiRoutes.adminCruiseLines}/${id}`, cruiseLineSchema),
      adminApiGet(
        `${ApiRoutes.adminCruiseLines}/${id}/cancellation-policies`,
        cancellationPolicyListResponseSchema,
      ),
      adminApiGet(
        `${ApiRoutes.adminCruiseLines}/${id}/inclusions`,
        cruiseLineInclusionsResponseSchema,
      ),
      adminApiGet(ApiRoutes.adminInclusionItemOptions, inclusionItemOptionsResponseSchema),
    ]);
    line = lineResult;
    policies = policyResult.data;
    inclusions = inclusionResult.data;
    activeItems = itemResult.data;
  } catch (error) {
    message = adminLoadError(error);
  }

  return (
    <section className="flex max-w-5xl flex-col gap-8">
      <AdminPageHeader
        eyebrow={catalogCopy.hub.eyebrow}
        title={line ? copy.editTitle(line.name) : copy.title}
      />
      {line ? (
        <>
          <CruiseLineForm initial={line} />
          <CancellationPoliciesEditor cruiseLineId={line.id} initial={policies} />
          <CruiseLineInclusionsEditor
            cruiseLineId={line.id}
            initial={inclusions}
            activeItems={activeItems}
          />
          <p className="max-w-3xl text-sm text-gray-600">{copy.laterSections}</p>
        </>
      ) : (
        <AdminAlert>{message}</AdminAlert>
      )}
    </section>
  );
}
