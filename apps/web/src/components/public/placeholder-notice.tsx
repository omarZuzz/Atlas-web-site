import { layoutCopy } from '@/data/navigation';

export function PlaceholderNotice() {
  return (
    <p className="rounded-card border border-dashed border-gold bg-bg-soft px-4 py-3 text-sm">
      {layoutCopy.placeholderNotice}
    </p>
  );
}
