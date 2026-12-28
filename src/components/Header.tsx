import { HeartGlyph, SpotifyGlyph } from './icons';

interface HeaderProps {
  playlistUrl: string;
}

export function Header({ playlistUrl }: HeaderProps) {
  return (
    <header className="relative z-20 w-full">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-8">
        <h1 className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight sm:text-xl">
          <img
            src={`${import.meta.env.BASE_URL}icon.svg`}
            alt=""
            className="h-8 w-8"
          />
          {/* Two lines on phones, where the playlist button leaves little room */}
          <span className="flex flex-col sm:flex-row sm:items-center sm:gap-1.5">
            <span className="text-xs font-semibold leading-4 tracking-normal text-white/75 sm:text-xl sm:font-extrabold sm:tracking-tight sm:text-white">
              Canciones para
            </span>{' '}
            <span className="flex items-center gap-1.5 leading-5">
              Miner
              <HeartGlyph className="heartbeat w-[18px] text-love" />
            </span>
          </span>
        </h1>

        {playlistUrl ? (
          <a
            href={playlistUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Seguir playlist en Spotify"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-white/10 pl-2.5 pr-4 text-[13px] font-bold ring-1 ring-inset ring-white/10 transition hover:bg-white/18 active:scale-95 sm:text-sm"
          >
            <SpotifyGlyph className="h-5 w-5 shrink-0 text-spotify" />
            <span>
              Seguir playlist<span className="hidden sm:inline"> en Spotify</span>
            </span>
          </a>
        ) : null}
      </div>
    </header>
  );
}
