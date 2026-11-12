import type { CSSProperties } from 'react';
import type { Biome } from '@/domain/types';

/** Exposes a section's biome colors as local custom properties for a badge or a card. */
export function biomeStyle(biome: Biome | undefined): CSSProperties {
  const name = biome ?? 'meadow';
  return {
    '--biome-bg': `var(--biome-${name}-bg)`,
    '--biome-fg': `var(--biome-${name}-fg)`,
    '--biome-accent': `var(--biome-${name}-accent)`,
  } as CSSProperties;
}
