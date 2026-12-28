import { ExternalLink, Music2 } from 'lucide-react';

interface HeaderProps {
  playlistUrl: string;
}

export function Header({ playlistUrl }: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 w-full border-b border-white/10 bg-[#121212]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1DB954] text-black shadow-md shadow-[#1DB954]/20">
            <Music2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <h1 className="text-base font-bold tracking-tight text-white sm:text-lg">
              Daily Song
            </h1>
            <p className="text-[11px] text-neutral-400">
              Una canción nueva cada día
            </p>
          </div>
        </div>

        {playlistUrl ? (
          <a
            href={playlistUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1DB954] px-3.5 py-2 text-xs font-semibold text-black transition hover:bg-[#1ed760] active:scale-95 sm:px-4 sm:text-sm"
          >
            <span>Seguir playlist en Spotify</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        ) : null}
      </div>
    </header>
  );
}
