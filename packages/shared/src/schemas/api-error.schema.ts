import { z } from 'zod';

/**
 * Forma estándar de todos los errores de la API.
 * En producción `message` nunca contiene trazas ni detalles internos.
 */
export const apiErrorSchema = z.object({
  statusCode: z.number().int(),
  error: z.string(),
  message: z.union([z.string(), z.array(z.string())]),
  path: z.string(),
  timestamp: z.string(),
});

export type ApiError = z.infer<typeof apiErrorSchema>;
