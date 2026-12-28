import { homeCopy } from '@/data/home-copy';
import { ArrowLeftIcon, ArrowRightIcon } from '../public-icons';

const variants = {
  /** Sobre la foto del hero: transparente con borde gris. */
  ghost: 'size-[34px] border-2 border-gray-200 text-white hover:bg-white/15',
  navy: 'size-[31px] border-[3px] border-gray-200 bg-navy text-white shadow-arrow disabled:bg-gray-400 disabled:shadow-none',
  large: 'size-11 border-4 border-gray-200 bg-navy text-white shadow-arrow',
} as const;

/** Flecha de carrusel (botón real con `aria-label`). */
export function CarouselArrow({
  direction,
  variant = 'navy',
  onClick,
  disabled,
  className = '',
}: {
  direction: 'prev' | 'next';
  variant?: keyof typeof variants;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}) {
  const Icon = direction === 'prev' ? ArrowLeftIcon : ArrowRightIcon;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={homeCopy.carousel[direction]}
      className={`inline-grid shrink-0 place-items-center rounded-full transition-transform enabled:hover:scale-105 disabled:cursor-default disabled:opacity-60 ${variants[variant]} ${className}`}
    >
      <Icon className={variant === 'large' ? 'size-6' : 'size-[18px]'} />
    </button>
  );
}
