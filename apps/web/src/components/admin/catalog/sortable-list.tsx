'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { z } from 'zod';
import { catalogCopy } from '@/data/catalog-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient } from '@/lib/api-client';
import { moveItem, sameOrder } from './sortable-state';

const copy = catalogCopy.order;

export interface SortableItem {
  id: string;
  name: string;
  isActive: boolean;
}

/**
 * Orden por arrastre (HTML5) con botones ↑/↓ para teclado. Guarda con PUT `{ ids }` en el orden
 * nuevo; la API valida que estén todos.
 */
export function SortableList({ initial, apiPath }: { initial: SortableItem[]; apiPath: string }) {
  const router = useRouter();
  const [saved, setSaved] = useState(initial);
  const [items, setItems] = useState(initial);
  const [dragging, setDragging] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dirty = !sameOrder(saved, items);

  const move = (from: number, to: number) => {
    setStatus(null);
    setItems((current) => moveItem(current, from, to));
  };

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await apiClient.put(apiPath, { schema: z.unknown(), json: { ids: items.map((i) => i.id) } });
      setSaved(items);
      setStatus(copy.saved);
      router.refresh();
    } catch (caught) {
      setError(adminActionError(caught));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {error ? (
        <p
          role="alert"
          className="rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {error}
        </p>
      ) : null}
      <ol className="flex flex-col gap-2">
        {items.map((item, index) => (
          <li
            key={item.id}
            draggable
            onDragStart={() => setDragging(index)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => {
              if (dragging !== null) move(dragging, index);
              setDragging(null);
            }}
            onDragEnd={() => setDragging(null)}
            className={[
              'flex cursor-grab items-center gap-3 rounded-card bg-white px-4 py-3 shadow-card',
              dragging === index ? 'opacity-50' : '',
            ].join(' ')}
          >
            <span aria-hidden="true" className="text-gray-400">
              ⠿
            </span>
            <span className="w-6 text-sm text-gray-600">{index + 1}</span>
            <span className="flex-1 text-navy">
              {item.name}{' '}
              {item.isActive ? null : (
                <span className="text-xs text-gray-600">{copy.inactiveSuffix}</span>
              )}
            </span>
            <button
              type="button"
              aria-label={copy.up(item.name)}
              disabled={index === 0 || saving}
              onClick={() => move(index, index - 1)}
              className="rounded-[var(--radius-field)] px-2 py-1 text-navy hover:bg-navy-50 disabled:opacity-30"
            >
              ↑
            </button>
            <button
              type="button"
              aria-label={copy.down(item.name)}
              disabled={index === items.length - 1 || saving}
              onClick={() => move(index, index + 1)}
              className="rounded-[var(--radius-field)] px-2 py-1 text-navy hover:bg-navy-50 disabled:opacity-30"
            >
              ↓
            </button>
          </li>
        ))}
      </ol>
      <p role="status" className={status ? 'text-sm font-bold text-navy' : 'sr-only'}>
        {status ?? ''}
      </p>
      <div>
        <button
          type="button"
          disabled={!dirty || saving}
          aria-busy={saving}
          onClick={() => void save()}
          className="rounded-[var(--radius-field)] bg-navy px-5 py-2 text-sm font-bold text-white hover:bg-navy-light disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? copy.saving : copy.save}
        </button>
      </div>
    </div>
  );
}
