/**
 * The 404 picture: a dashed trail that stops at the edge of a cliff, and a lost map pin with a
 * question mark. Drawn with the meadow biome tokens, so it follows the light and dark themes.
 * It is decoration only; the page text says everything.
 */
export function NotFoundScene({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 320 170"
      aria-hidden="true"
      focusable="false"
      role="presentation"
    >
      <rect width="320" height="170" rx="20" style={{ fill: 'var(--biome-meadow-bg)' }} />
      {/* The void below the cliff. */}
      <path
        d="M214 118 L320 118 V170 H214 Z"
        style={{ fill: 'color-mix(in srgb, black 45%, var(--biome-meadow-bg))' }}
      />
      {/* The meadow, ending in a cliff. */}
      <path
        d="M0 118 H206 Q214 118 214 126 L214 140 L200 150 L214 160 V170 H0 Z"
        style={{ fill: 'var(--biome-meadow-accent)' }}
      />
      <path
        d="M0 118 H206 Q214 118 214 126"
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
        style={{ stroke: 'var(--biome-meadow-fg)' }}
      />
      {/* Grass tufts. */}
      {[28, 70, 120, 168].map((x) => (
        <path
          key={x}
          d={`M${x} 140 l3 -10 l3 10 M${x + 8} 140 l3 -7 l3 7`}
          fill="none"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ stroke: 'var(--biome-meadow-fg)', opacity: 0.55 }}
        />
      ))}
      {/* The trail: dashed, and it stops at the edge. */}
      <path
        d="M-6 160 C40 146 70 126 110 128 C150 130 170 120 207 119"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="2 11"
        style={{ stroke: 'var(--biome-meadow-fg)' }}
      />
      {/* The lost pin and its question mark. */}
      <g transform="translate(150 22)">
        <path
          d="M0 0 C-16 0 -26 11 -26 25 C-26 44 0 72 0 72 C0 72 26 44 26 25 C26 11 16 0 0 0 Z"
          strokeWidth="4"
          strokeLinejoin="round"
          style={{ fill: 'var(--biome-meadow-accent)', stroke: 'var(--biome-meadow-fg)' }}
        />
        <circle cx="0" cy="25" r="14" style={{ fill: 'var(--biome-meadow-bg)' }} />
        <text
          x="0"
          y="33"
          textAnchor="middle"
          style={{
            fill: 'var(--biome-meadow-fg)',
            fontFamily: 'var(--font-heading)',
            fontSize: '24px',
            fontWeight: 800,
          }}
        >
          ?
        </text>
      </g>
    </svg>
  );
}
