import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { SongEntry } from '../types/song';
import { formatSongDateLabel } from '../hooks/useMadridCountdown';
import { getCoverThumbnail, useCoverPalette } from '../lib/coverPalette';
import { Equalizer } from './icons';

interface DayStripProps {
  songs: SongEntry[];
  activeIndex: number;
  todayDateStr: string;
  playingDate: string | null;
  isOpened: (date: string) => boolean;
  onSelect: (index: number) => void;
}

/** Covers farther than this from the current day are not sampled for colour. */
const PALETTE_RANGE = 10;

const tileClass = (active: boolean) =>
  `relative h-9 w-9 shrink-0 overflow-hidden rounded-[9px] transition duration-300 ${
    active ? 'scale-[1.12] ring-2 ring-white' : 'opacity-60 hover:opacity-100'
  }`;

interface DayTileProps {
  song: SongEntry;
  active: boolean;
  near: boolean;
  opened: boolean;
  playing: boolean;
}

function DayTile({ song, active, near, opened, playing }: DayTileProps) {
  const palette = useCoverPalette(song.coverUrl, near);

  return (
    <span className={tileClass(active)} style={palette}>
      {opened ? (
        <img
          src={song.coverUrl ? getCoverThumbnail(song.coverUrl) : undefined}
          alt=""
          loading="lazy"
          className="h-full w-full bg-(--tone) object-cover"
        />
      ) : null}
      <AnimatePresence initial={false}>
        {opened ? null : (
          <motion.span
            key="gift"
            // Stays wrapped until the big card is open, so it never spoils the cover
            exit={{ opacity: 0, transition: { duration: 0.4, delay: 1 } }}
            className="absolute inset-0 bg-(--paper)"
          >
            <span className="absolute inset-y-0 left-1/2 -ml-[2.5px] w-[5px] bg-(--ribbon)" />
            <span className="absolute inset-x-0 top-1/2 -mt-[2.5px] h-[5px] bg-(--ribbon)" />
          </motion.span>
        )}
      </AnimatePresence>
      {playing ? (
        <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-spotify">
          <Equalizer className="h-3.5" />
        </span>
      ) : null}
    </span>
  );
}

export function DayStrip({
  songs,
  activeIndex,
  todayDateStr,
  playingDate,
  isOpened,
  onSelect,
}: DayStripProps) {
  const stripRef = useRef<HTMLElement | null>(null);

  // Keep the current day in view as the history grows
  useEffect(() => {
    const strip = stripRef.current;
    const tile = strip?.querySelector<HTMLElement>('[aria-current="true"]');
    if (strip && tile) {
      strip.scrollTo({
        left: tile.offsetLeft + tile.offsetWidth / 2 - strip.clientWidth / 2,
        behavior: 'smooth',
      });
    }
  }, [activeIndex]);

  const tomorrowActive = activeIndex === songs.length;
  const buttonClass = 'flex h-12 w-11 shrink-0 items-center justify-center rounded-xl';

  return (
    <nav
      ref={stripRef}
      aria-label="Indicadores de días"
      className="no-scrollbar relative w-full overflow-x-auto"
    >
      <div className="mx-auto flex w-max px-4">
        {songs.map((song, index) => {
          const active = index === activeIndex;
          return (
            <button
              key={song.date}
              type="button"
              onClick={() => onSelect(index)}
              aria-label={`Ir a ${formatSongDateLabel(song.date, todayDateStr)}`}
              aria-current={active ? 'true' : undefined}
              className={buttonClass}
            >
              <DayTile
                song={song}
                active={active}
                near={Math.abs(index - activeIndex) <= PALETTE_RANGE}
                opened={isOpened(song.date)}
                playing={playingDate === song.date}
              />
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => onSelect(songs.length)}
          aria-label="Ir a Mañana"
          aria-current={tomorrowActive ? 'true' : undefined}
          className={buttonClass}
        >
          <span
            className={`${tileClass(tomorrowActive)} flex items-center justify-center bg-white/12 text-base font-extrabold`}
          >
            ?
          </span>
        </button>
      </div>
    </nav>
  );
}
