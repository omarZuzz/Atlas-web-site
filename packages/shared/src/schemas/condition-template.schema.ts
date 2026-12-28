import { z } from 'zod';

/** HU-CRU-08 · La plantilla general de condiciones (D-44). */
export const conditionTemplateSchema = z.object({
  id: z.string(),
  body: z.string(),
  updatedAt: z.string(),
});
export type ConditionTemplate = z.infer<typeof conditionTemplateSchema>;

/** `data` es null mientras Atlas no la haya escrito. */
export const generalConditionTemplateResponseSchema = z.object({
  data: conditionTemplateSchema.nullable(),
});
export type GeneralConditionTemplateResponse = z.infer<
  typeof generalConditionTemplateResponseSchema
>;

export interface SaveConditionTemplateRequest {
  body: string;
}
