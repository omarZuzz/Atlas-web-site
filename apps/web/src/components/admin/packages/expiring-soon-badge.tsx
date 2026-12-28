import { packageCopy as copy } from '@/data/package-copy';

/** HU-CRU-32 (D-72): Publicado cuya fecha límite llega en 7 días o menos. Sin avisos en la campana. */
export function ExpiringSoonBadge() {
  return (
    <span
      title={copy.list.expiringSoon}
      className="rounded-full bg-danger-soft px-2 py-0.5 text-xs font-bold text-danger"
    >
      {copy.list.expiringSoonBadge}
    </span>
  );
}
