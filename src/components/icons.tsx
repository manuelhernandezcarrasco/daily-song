interface IconProps {
  className?: string;
}

export const HEART_PATH =
  'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z';

export function HeartGlyph({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d={HEART_PATH} />
    </svg>
  );
}

export function SpotifyGlyph({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="currentColor" />
      <g fill="none" stroke="var(--glyph-ink, #0b0d0c)" strokeLinecap="round">
        <path d="M6 8.9c4-1.2 8.6-.8 12.2 1.2" strokeWidth="2" />
        <path d="M6.6 12.4c3.4-1 7.2-.6 10.2 1.1" strokeWidth="1.7" />
        <path d="M7.2 15.7c2.8-.8 5.8-.5 8.3.9" strokeWidth="1.4" />
      </g>
    </svg>
  );
}

export function Equalizer({ className = '' }: IconProps) {
  return (
    <span className={`flex items-end gap-[2px] ${className}`} aria-hidden="true">
      <span className="eq-bar" />
      <span className="eq-bar" />
      <span className="eq-bar" />
    </span>
  );
}
