import {
  Bath, BedDouble, Car, Check, Coffee, CookingPot, Flame, Laptop, type LucideIcon, Snowflake, Sun, Tv, WashingMachine, Wifi,
} from 'lucide-react';

/** Content refers to icons by key (so Lita can store them as text); unknown keys get a neutral check. */
const ICONS: Record<string, LucideIcon> = {
  wifi: Wifi, snowflake: Snowflake, 'cooking-pot': CookingPot, 'bed-double': BedDouble, tv: Tv, bath: Bath, coffee: Coffee,
  laptop: Laptop, car: Car, flame: Flame, sun: Sun, 'washing-machine': WashingMachine, check: Check,
};

export function ContentIcon({ name, size = 22 }: { name: string; size?: number }) {
  const Icon = ICONS[name] ?? Check;
  return <Icon size={size} strokeWidth={1.4} aria-hidden="true" />;
}
