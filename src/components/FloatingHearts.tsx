import { memo } from 'react';
import type { CSSProperties } from 'react';
import { HeartGlyph } from './icons';

/* left (%), size (px), rise time (s), start offset (s), sideways drift (px) */
const HEARTS = [
  [5, 18, 15, 0, 22],
  [14, 30, 19, 7, -18],
  [24, 13, 13, 4, 16],
  [35, 22, 17, 11, -24],
  [46, 15, 14, 8, 18],
  [57, 26, 20, 2, -16],
  [67, 14, 13, 10, 20],
  [77, 32, 18, 14, -22],
  [87, 18, 15, 5, 16],
  [95, 24, 17, 9, -20],
] as const;

/** Hearts drifting up behind the cards; they glow brighter while a song plays. */
export const FloatingHearts = memo(function FloatingHearts({ playing }: { playing: boolean }) {
  return (
    <div
      aria-hidden="true"
      data-playing={playing}
      className="floating-hearts pointer-events-none fixed inset-0 -z-10 overflow-hidden text-love"
    >
      {HEARTS.map(([left, size, duration, offset, drift]) => (
        <span
          key={left}
          className="floating-heart"
          style={
            {
              left: `${left}%`,
              width: size,
              animationDuration: `${duration}s`,
              // Negative delay: some hearts are already on screen at load
              animationDelay: `-${offset}s`,
              '--drift': `${drift}px`,
            } as CSSProperties
          }
        >
          <HeartGlyph className="w-full" />
        </span>
      ))}
    </div>
  );
});
