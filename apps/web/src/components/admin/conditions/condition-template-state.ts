import { CONDITIONS_BODY_MAX } from '@atlas/shared';

/** Antes de enviar; la API repite la regla tras sanear el texto (HU-CRU-08). */
export const validateConditionBody = (body: string): 'required' | 'tooLong' | null => {
  const text = body.trim();
  if (!text) return 'required';
  if (text.length > CONDITIONS_BODY_MAX) return 'tooLong';
  return null;
};
