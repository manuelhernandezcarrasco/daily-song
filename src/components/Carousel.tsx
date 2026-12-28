import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { CSSProperties, ReactNode, Ref } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'framer-motion';
import type { MotionValue } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { SongEntry } from '../types/song';
import type { UseAudioPlayerResult } from '../hooks/useAudioPlayer';
import {
  formatSongDateLabel,
  getMadridTodayDateString,
} from '../hooks/useMadridCountdown';
import { TOMORROW_STYLE, useCoverPalette } from '../lib/coverPalette';
import type { PaletteStyle } from '../lib/coverPalette';
import { formatLongDate, getNextDate } from '../lib/dates';
import { DayStrip } from './DayStrip';
import { GiftBurst } from './GiftBurst';
import type { BurstOrigin } from './GiftBurst';
import { GiftCard } from './GiftCard';
import { SongCard } from './SongCard';
import { TomorrowCard } from './TomorrowCard';

interface CarouselProps {
  songs: SongEntry[];
  isOpened: (date: string) => boolean;
  onOpenGift: (song: SongEntry) => void;
  audioPlayer: UseAudioPlayerResult;
}

/** Slides within this distance sample their cover, ready before they are swiped in. */
const PALETTE_RANGE = 3;

interface SlideProps {
  ref: Ref<HTMLDivElement>;
  index: number;
  position: MotionValue<number>;
  isActive: boolean;
  palette: PaletteStyle;
  title: string;
  subtitle: string;
  onSelect: () => void;
  children: ReactNode;
}

/** Shared frame of every day: coverflow depth plus the date underneath. */
function Slide({
  ref,
  index,
  position,
  isActive,
  palette,
  title,
  subtitle,
  onSelect,
  children,
}: SlideProps) {
  const reduceMotion = useReducedMotion();
  const offset = useTransform(position, (value) =>
    Math.max(-1, Math.min(1, index - value)),
  );
  const scale = useTransform(offset, (value) => 1 - Math.abs(value) * 0.1);
  const rotateY = useTransform(offset, (value) => (reduceMotion ? 0 : value * -16));
  // Neighbours lean in so a sliver of them always shows on narrow phones
  const x = useTransform(offset, (value) => value * -24);
  const opacity = useTransform(offset, (value) => 1 - Math.abs(value) * 0.5);

  return (
    <div
      ref={ref}
      data-active={isActive}
      style={palette}
      // A neighbour comes to the centre first; its controls work once it is there
      onClickCapture={(event) => {
        if (!isActive) {
          event.preventDefault();
          event.stopPropagation();
          onSelect();
        }
      }}
      className={`relative w-(--card-w) shrink-0 snap-center ${
        isActive ? 'z-10' : 'z-0 cursor-pointer'
      }`}
    >
      <motion.div style={{ x, scale, rotateY, opacity, transformPerspective: 1200 }}>
        <div className="card">{children}</div>
        <p className="relative mt-3 text-center">
          <span className="block text-xl font-extrabold leading-6 tracking-tight">
            {title}
          </span>
          <span className="block text-sm font-medium leading-5 text-white/75">
            {subtitle}
          </span>
        </p>
      </motion.div>
    </div>
  );
}

interface SongSlideProps {
  ref: Ref<HTMLDivElement>;
  index: number;
  song: SongEntry;
  position: MotionValue<number>;
  isActive: boolean;
  isNear: boolean;
  opened: boolean;
  todayDateStr: string;
  audioPlayer: UseAudioPlayerResult;
  onSelect: () => void;
  onOpenGift: (song: SongEntry) => void;
  onBurst: (origin: BurstOrigin) => void;
}

function SongSlide({
  ref,
  index,
  song,
  position,
  isActive,
  isNear,
  opened,
  todayDateStr,
  audioPlayer,
  onSelect,
  onOpenGift,
  onBurst,
}: SongSlideProps) {
  const palette = useCoverPalette(song.coverUrl, isNear);
  const isToday = song.date === todayDateStr;
  const longDate = formatLongDate(song.date);
  const [weekday, dayAndMonth] = longDate.split(', ');

  const handleOpen = (card: HTMLElement) => {
    // Audio must start inside the tap itself, or mobile browsers block it
    onOpenGift(song);
    navigator.vibrate?.([14, 60, 26]);
    const rect = card.getBoundingClientRect();
    onBurst({
      id: Date.now(),
      x: rect.left + rect.width / 2,
      y: rect.top + rect.width / 2,
      palette,
    });
  };

  return (
    <Slide
      ref={ref}
      index={index}
      position={position}
      isActive={isActive}
      palette={palette}
      title={isToday ? 'Hoy' : (dayAndMonth ?? longDate)}
      subtitle={isToday ? longDate : dayAndMonth ? weekday : ''}
      onSelect={onSelect}
    >
      <AnimatePresence initial={false}>
        {opened ? (
          <SongCard
            key="song"
            song={song}
            isActiveCard={isActive}
            audioPlayer={audioPlayer}
          />
        ) : (
          <GiftCard
            key="gift"
            date={song.date}
            dateLabel={formatSongDateLabel(song.date, todayDateStr)}
            isToday={isToday}
            onOpen={handleOpen}
          />
        )}
      </AnimatePresence>
    </Slide>
  );
}

export function Carousel({
  songs,
  isOpened,
  onOpenGift,
  audioPlayer,
}: CarouselProps) {
  // Order chronologically from left to right: oldest -> ... -> today -> tomorrow
  const chronologicalSongs = useMemo(
    () => [...songs].sort((a, b) => a.date.localeCompare(b.date)),
    [songs],
  );

  const todayDateStr = useMemo(() => getMadridTodayDateString(), []);
  const totalSlides = chronologicalSongs.length + 1; // +1 for TomorrowCard
  const initialIndex = Math.max(0, chronologicalSongs.length - 1);

  const [activeIndex, setActiveIndex] = useState<number>(initialIndex);
  const [burst, setBurst] = useState<BurstOrigin | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const prevActiveIndexRef = useRef<number>(initialIndex);
  const position = useMotionValue(initialIndex);
  const reduceMotion = useReducedMotion();

  const activeSong = chronologicalSongs[activeIndex] as SongEntry | undefined;
  const activePalette = useCoverPalette(activeSong?.coverUrl);
  const glow = activeSong ? activePalette['--paper'] : 'hsl(150 12% 22%)';
  const playingDate = audioPlayer.isPlaying ? audioPlayer.activeSongDate : null;

  // Fractional index of the centred slide; drives depth and the active day
  const syncPosition = useCallback(() => {
    const track = trackRef.current;
    const first = slideRefs.current[0];
    const last = slideRefs.current[totalSlides - 1];
    if (!track || !first || !last) {
      return;
    }
    // Measured end to end: offsetLeft is rounded, and per-slide error adds up
    const distance = last.offsetLeft - first.offsetLeft;
    const next = distance > 0 ? (track.scrollLeft / distance) * (totalSlides - 1) : 0;
    // Settle on exact integers so a resting card has no transform and stays crisp
    const nearest = Math.round(next);
    position.set(Math.abs(next - nearest) < 0.01 ? nearest : next);
    setActiveIndex(Math.max(0, Math.min(totalSlides - 1, nearest)));
  }, [position, totalSlides]);

  const scrollToIndex = useCallback(
    (index: number, behavior: ScrollBehavior = 'smooth') => {
      const clamped = Math.max(0, Math.min(totalSlides - 1, index));
      slideRefs.current[clamped]?.scrollIntoView({
        behavior: reduceMotion ? 'auto' : behavior,
        inline: 'center',
        block: 'nearest',
      });
    },
    [reduceMotion, totalSlides],
  );

  // Default initial scroll position to today's card (center)
  useLayoutEffect(() => {
    slideRefs.current[initialIndex]?.scrollIntoView({
      behavior: 'instant',
      inline: 'center',
      block: 'nearest',
    });
    syncPosition();
  }, [initialIndex, syncPosition]);

  useEffect(() => {
    window.addEventListener('resize', syncPosition);
    return () => window.removeEventListener('resize', syncPosition);
  }, [syncPosition]);

  // Pause audio automatically when switching to a different card
  useEffect(() => {
    if (prevActiveIndexRef.current !== activeIndex) {
      const song = chronologicalSongs[activeIndex];
      if (!song || audioPlayer.activeSongDate !== song.date) {
        audioPlayer.pause();
      }
      prevActiveIndexRef.current = activeIndex;
    }
  }, [activeIndex, chronologicalSongs, audioPlayer]);

  const arrowClass =
    'absolute top-[calc(var(--card-h)/2-24px)] z-20 hidden h-12 w-12 items-center justify-center rounded-full bg-black/45 ring-1 ring-inset ring-white/15 backdrop-blur-md transition hover:scale-105 hover:bg-black/70 active:scale-95 disabled:pointer-events-none disabled:opacity-0 md:flex';

  return (
    <section aria-label="Carrusel de canciones diarias" className="w-full">
      <div
        aria-hidden="true"
        data-lit={activeSong ? isOpened(activeSong.date) : false}
        data-playing={Boolean(activeSong) && playingDate === activeSong?.date}
        style={{ '--glow': glow } as CSSProperties}
        className="ambient pointer-events-none fixed inset-0 -z-10"
      />

      <div className="relative">
        <button
          type="button"
          onClick={() => scrollToIndex(activeIndex - 1)}
          disabled={activeIndex <= 0}
          aria-label="Día anterior"
          className={`${arrowClass} left-[calc(50%-var(--card-w)/2-74px)]`}
        >
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
        </button>

        {/* Horizontal snap carousel */}
        <div
          ref={trackRef}
          onScroll={syncPosition}
          className="track no-scrollbar relative flex w-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden"
        >
          {chronologicalSongs.map((song, idx) => (
            <SongSlide
              key={song.date}
              ref={(el) => {
                slideRefs.current[idx] = el;
              }}
              index={idx}
              song={song}
              position={position}
              isActive={activeIndex === idx}
              isNear={Math.abs(idx - activeIndex) <= PALETTE_RANGE}
              opened={isOpened(song.date)}
              todayDateStr={todayDateStr}
              audioPlayer={audioPlayer}
              onSelect={() => scrollToIndex(idx)}
              onOpenGift={onOpenGift}
              onBurst={setBurst}
            />
          ))}

          <Slide
            ref={(el) => {
              slideRefs.current[chronologicalSongs.length] = el;
            }}
            index={chronologicalSongs.length}
            position={position}
            isActive={activeIndex === chronologicalSongs.length}
            palette={TOMORROW_STYLE}
            title="Mañana"
            subtitle={formatLongDate(getNextDate(todayDateStr))}
            onSelect={() => scrollToIndex(chronologicalSongs.length)}
          >
            <TomorrowCard />
          </Slide>
        </div>

        <button
          type="button"
          onClick={() => scrollToIndex(activeIndex + 1)}
          disabled={activeIndex >= totalSlides - 1}
          aria-label="Día siguiente"
          className={`${arrowClass} right-[calc(50%-var(--card-w)/2-74px)]`}
        >
          <ChevronRight className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>

      {totalSlides > 1 ? (
        <div className="relative z-20 mt-2">
          <DayStrip
            songs={chronologicalSongs}
            activeIndex={activeIndex}
            todayDateStr={todayDateStr}
            playingDate={playingDate}
            isOpened={isOpened}
            onSelect={scrollToIndex}
          />
        </div>
      ) : null}

      {burst ? (
        <GiftBurst key={burst.id} origin={burst} onDone={() => setBurst(null)} />
      ) : null}
    </section>
  );
}
