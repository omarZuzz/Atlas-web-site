import { catalogCopy } from '@/data/catalog-copy';

export function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <span
      className={
        isActive
          ? 'rounded-pill bg-navy-50 px-2 py-0.5 text-xs font-bold text-navy'
          : 'rounded-pill bg-bg-soft px-2 py-0.5 text-xs font-bold text-gray-600'
      }
    >
      {isActive ? catalogCopy.status.active : catalogCopy.status.inactive}
    </span>
  );
}
