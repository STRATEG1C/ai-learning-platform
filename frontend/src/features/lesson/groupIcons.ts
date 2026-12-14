import {
  BookOpen,
  Blocks,
  Boxes,
  Braces,
  Code,
  Database,
  FileText,
  Globe,
  Layers,
  Microscope,
  Package,
  Rocket,
  Server,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { GroupIcon } from '@/domain/types';

/** The icons a group of lessons can pick in course.json (`groups[].icon`). */
export const GROUP_ICONS: Record<GroupIcon, LucideIcon> = {
  book: BookOpen,
  blocks: Blocks,
  boxes: Boxes,
  braces: Braces,
  code: Code,
  database: Database,
  file: FileText,
  globe: Globe,
  layers: Layers,
  microscope: Microscope,
  package: Package,
  rocket: Rocket,
  server: Server,
  wrench: Wrench,
};
