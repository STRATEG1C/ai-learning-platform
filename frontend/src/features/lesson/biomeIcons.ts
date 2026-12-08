import {
  Castle,
  Cloud,
  Hammer,
  House,
  Pickaxe,
  Sprout,
  TreePine,
  type LucideIcon,
} from 'lucide-react';
import type { Biome } from '@/domain/types';

/** One icon per biome, shared by the list view and (from M6) the map. */
export const BIOME_ICONS: Record<Biome, LucideIcon> = {
  meadow: Sprout,
  forest: TreePine,
  mines: Pickaxe,
  forge: Hammer,
  village: House,
  sky: Cloud,
  castle: Castle,
};
