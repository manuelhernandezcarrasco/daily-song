interface IconProps {
  className?: string;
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
