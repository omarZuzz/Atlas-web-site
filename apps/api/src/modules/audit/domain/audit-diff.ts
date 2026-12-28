import type { AuditData, AuditValue } from './audit-entry.js';

/** Valor ya normalizado a JSON (fechas en ISO, sin `undefined`). */
export type AuditJson =
  string | number | boolean | null | AuditJson[] | { [key: string]: AuditJson };

/** Un campo que cambió entre `before` y `after` (HU-CRU-52 · criterio 2). */
export interface AuditChange {
  /** Ruta del campo: `title`, `fares[id=f1].programPriceUsd`, `badges[0]`. */
  path: string;
  before: AuditJson;
  after: AuditJson;
}

type JsonObject = { [key: string]: AuditJson };

const normalize = (value: AuditValue): AuditJson => {
  if (value === undefined || value === null) return null;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(normalize);
  if (typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, item]) => item !== undefined)
        .map(([key, item]) => [key, normalize(item)]),
    );
  }
  return value;
};

const isObject = (value: AuditJson): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const idOf = (value: AuditJson): string | null =>
  isObject(value) && typeof value.id === 'string' ? value.id : null;

/** Las listas de objetos con `id` se comparan por id (orden y altas/bajas); el resto, por posición. */
const keyedById = (list: AuditJson[]): Map<string, AuditJson> | null => {
  const map = new Map<string, AuditJson>();
  for (const item of list) {
    const id = idOf(item);
    if (id === null || map.has(id)) return null;
    map.set(id, item);
  }
  return map;
};

const walk = (path: string, before: AuditJson, after: AuditJson, out: AuditChange[]): void => {
  if (isObject(before) && isObject(after)) {
    const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
    for (const key of keys) {
      walk(path ? `${path}.${key}` : key, before[key] ?? null, after[key] ?? null, out);
    }
    return;
  }
  if (Array.isArray(before) && Array.isArray(after)) {
    const beforeById = keyedById(before);
    const afterById = keyedById(after);
    if (beforeById && afterById && (beforeById.size > 0 || afterById.size > 0)) {
      const ids = [...new Set([...beforeById.keys(), ...afterById.keys()])];
      for (const id of ids) {
        walk(`${path}[id=${id}]`, beforeById.get(id) ?? null, afterById.get(id) ?? null, out);
      }
      return;
    }
    const length = Math.max(before.length, after.length);
    for (let index = 0; index < length; index += 1) {
      walk(`${path}[${index}]`, before[index] ?? null, after[index] ?? null, out);
    }
    return;
  }
  if (JSON.stringify(before) !== JSON.stringify(after)) {
    out.push({ path, before, after });
  }
};

/**
 * Función pura: lista los campos que cambiaron entre dos fotos de la bitácora, de forma estable
 * (claves ordenadas). Sirve para la pestaña Historial del paquete (módulo 07) y para HU-SEG-03.
 */
export const diffAuditData = (
  before: AuditData | null | undefined,
  after: AuditData | null | undefined,
): AuditChange[] => {
  const changes: AuditChange[] = [];
  walk('', normalize(before ?? {}), normalize(after ?? {}), changes);
  return changes;
};
