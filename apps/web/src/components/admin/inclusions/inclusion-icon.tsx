import type { InclusionIcon as InclusionIconName } from '@atlas/shared';
import {
  faBed,
  faBus,
  faCamera,
  faCheck,
  faChild,
  faHandHoldingDollar,
  faMartiniGlass,
  faMugHot,
  faPassport,
  faPersonHiking,
  faPlane,
  faReceipt,
  faShieldHalved,
  faShip,
  faSpa,
  faSuitcaseRolling,
  faTicket,
  faUmbrellaBeach,
  faUtensils,
  faWater,
  faWifi,
  faXmark,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons';

/** D-41: los íconos permitidos (`INCLUSION_ICONS`) con su dibujo de Font Awesome Free. */
export const INCLUSION_ICON_DEFINITIONS: Record<InclusionIconName, IconDefinition> = {
  ship: faShip,
  bed: faBed,
  plane: faPlane,
  bus: faBus,
  'suitcase-rolling': faSuitcaseRolling,
  utensils: faUtensils,
  'mug-hot': faMugHot,
  'martini-glass': faMartiniGlass,
  wifi: faWifi,
  'umbrella-beach': faUmbrellaBeach,
  water: faWater,
  'person-hiking': faPersonHiking,
  camera: faCamera,
  spa: faSpa,
  child: faChild,
  ticket: faTicket,
  passport: faPassport,
  'shield-halved': faShieldHalved,
  'hand-holding-dollar': faHandHoldingDollar,
  receipt: faReceipt,
  check: faCheck,
  xmark: faXmark,
};

/**
 * Dibuja el ícono como SVG en línea, sin el CSS ni el JavaScript de Font Awesome: sirve en
 * componentes de servidor y de cliente. Es decorativo: el texto del ítem va al lado.
 */
export function InclusionIcon({
  name,
  className = 'h-4 w-4',
}: {
  name: InclusionIconName;
  className?: string;
}) {
  const [width, height, , , path] = INCLUSION_ICON_DEFINITIONS[name].icon;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${width} ${height}`}
      className={`inline-block fill-current ${className}`}
    >
      {(Array.isArray(path) ? path : [path]).map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
