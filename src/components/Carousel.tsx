import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { SongEntry } from '../types/song';
import type { UseAudioPlayerResult } from '../hooks/useAudioPlayer';
import {
  formatSongDateLabel,
  getMadridTodayDateString,
} from '../hooks/useMadridCountdown';
import { GiftCard } from './GiftCard';
import { SongCard } from './SongCard';
import { TomorrowCard } from './TomorrowCard';

interface CarouselProps {
  songs: SongEntry[];
  isOpened: (date: string) => boolean;
  onOpenGift: (song: SongEntry) => void;
  audioPlayer: UseAudioPlayerResult;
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
  const trackRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hasInitializedScrollRef = useRef(false);
  const prevActiveIndexRef = useRef<number>(initialIndex);

  const scrollToIndex = useCallback(
    (index: number, behavior: ScrollBehavior = 'smooth') => {
      const clamped = Math.max(0, Math.min(totalSlides - 1, index));
      const slide = slideRefs.current[clamped];
      if (slide) {
        slide.scrollIntoView({
          behavior,
          inline: 'center',
          block: 'nearest',
        });
      }
      setActiveIndex(clamped);
    },
    [totalSlides],
  );

  // Default initial scroll position to today's card (center)
  useEffect(() => {
    if (hasInitializedScrollRef.current && chronologicalSongs.length === 0) {
      return;
    }
    const targetIndex = Math.max(0, chronologicalSongs.length - 1);
    const frameId = window.requestAnimationFrame(() => {
      scrollToIndex(targetIndex, 'auto');
      hasInitializedScrollRef.current = true;
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [chronologicalSongs.length, scrollToIndex]);

  // Pause audio automatically when switching to a different card
  useEffect(() => {
    if (prevActiveIndexRef.current !== activeIndex) {
      const activeSong = chronologicalSongs[activeIndex];
      if (!activeSong || audioPlayer.activeSongDate !== activeSong.date) {
        audioPlayer.pause();
      }
      prevActiveIndexRef.current = activeIndex;
    }
  }, [activeIndex, chronologicalSongs, audioPlayer]);

  // Sync activeIndex while user swipes/scrolls horizontally
  const handleScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) {
      return;
    }

    const trackCenter = track.scrollLeft + track.clientWidth / 2;
    let closestIndex = 0;
    let closestDistance = Number.POSITIVE_INFINITY;

    slideRefs.current.forEach((slide, idx) => {
      if (!slide) {
        return;
      }
      const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
      const distance = Math.abs(trackCenter - slideCenter);
      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = idx;
      }
    });

    setActiveIndex(closestIndex);
  }, []);

  const canGoPrev = activeIndex > 0;
  const canGoNext = activeIndex < totalSlides - 1;

  return (
    <section
      aria-label="Carrusel de canciones diarias"
      className="relative flex w-full flex-1 flex-col items-center justify-center py-4 sm:py-8"
    >
      {/* Desktop navigation arrows */}
      <div className="pointer-events-none relative flex w-full max-w-5xl items-center justify-center">
        <button
          type="button"
          onClick={() => scrollToIndex(activeIndex - 1)}
          disabled={!canGoPrev}
          aria-label="Día anterior"
          className="pointer-events-auto absolute left-4 z-10 hidden h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#181818]/90 text-white shadow-lg backdrop-blur transition hover:border-white/30 hover:bg-[#242424] disabled:cursor-not-allowed disabled:opacity-30 md:flex"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Horizontal snap carousel */}
        <div
          ref={trackRef}
          onScroll={handleScroll}
          className="no-scrollbar pointer-events-auto flex w-full snap-x snap-mandatory gap-4 overflow-x-auto px-[calc((100vw-min(86vw,360px))/2)] py-2 sm:gap-6 md:px-[calc((min(100vw,64rem)-360px)/2)]"
        >
          {chronologicalSongs.map((song, idx) => {
            const opened = isOpened(song.date);
            const dateLabel = formatSongDateLabel(song.date, todayDateStr);
            const isToday =
              song.date === todayDateStr ||
              idx === chronologicalSongs.length - 1;
            const isActiveCard = activeIndex === idx;

            return (
              <div
                key={song.date}
                ref={(el) => {
                  slideRefs.current[idx] = el;
                }}
                className={`flex w-[min(86vw,360px)] shrink-0 snap-center flex-col items-center gap-3 transition-opacity duration-200 ${
                  isActiveCard ? 'opacity-100' : 'opacity-65'
                }`}
              >
                <AnimatePresence mode="wait">
                  {opened ? (
                    <SongCard
                      key={`song-${song.date}`}
                      song={song}
                      dateLabel={dateLabel}
                      isToday={isToday}
                      isActiveCard={isActiveCard}
                      audioPlayer={audioPlayer}
                    />
                  ) : (
                    <GiftCard
                      key={`gift-${song.date}`}
                      dateLabel={dateLabel}
                      isToday={isToday}
                      onOpen={() => onOpenGift(song)}
                    />
                  )}
                </AnimatePresence>

                <span
                  className={`text-xs font-medium tracking-wide ${
                    isActiveCard ? 'text-white' : 'text-neutral-500'
                  }`}
                >
                  {dateLabel}
                </span>
              </div>
            );
          })}

          {/* Tomorrow placeholder card */}
          <div
            ref={(el) => {
              slideRefs.current[chronologicalSongs.length] = el;
            }}
            className={`flex w-[min(86vw,360px)] shrink-0 snap-center flex-col items-center gap-3 transition-opacity duration-200 ${
              activeIndex === chronologicalSongs.length
                ? 'opacity-100'
                : 'opacity-65'
            }`}
          >
            <TomorrowCard />
            <span
              className={`text-xs font-medium tracking-wide ${
                activeIndex === chronologicalSongs.length
                  ? 'text-white'
                  : 'text-neutral-500'
              }`}
            >
              Mañana
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => scrollToIndex(activeIndex + 1)}
          disabled={!canGoNext}
          aria-label="Día siguiente"
          className="pointer-events-auto absolute right-4 z-10 hidden h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#181818]/90 text-white shadow-lg backdrop-blur transition hover:border-white/30 hover:bg-[#242424] disabled:cursor-not-allowed disabled:opacity-30 md:flex"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Date indicators */}
      {totalSlides > 1 ? (
        <nav
          aria-label="Indicadores de días"
          className="mt-4 flex max-w-full items-center gap-1.5 overflow-x-auto px-4 py-1 no-scrollbar"
        >
          {chronologicalSongs.map((song, idx) => {
            const label = formatSongDateLabel(song.date, todayDateStr);
            const active = activeIndex === idx;
            return (
              <button
                key={song.date}
                type="button"
                onClick={() => scrollToIndex(idx)}
                aria-label={`Ir a ${label}`}
                aria-current={active ? 'true' : undefined}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                  active
                    ? 'bg-[#1DB954] text-black'
                    : 'bg-white/10 text-neutral-400 hover:bg-white/15 hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => scrollToIndex(chronologicalSongs.length)}
            aria-label="Ir a Mañana"
            aria-current={
              activeIndex === chronologicalSongs.length ? 'true' : undefined
            }
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
              activeIndex === chronologicalSongs.length
                ? 'bg-[#1DB954] text-black'
                : 'bg-white/10 text-neutral-400 hover:bg-white/15 hover:text-white'
            }`}
          >
            ?
          </button>
        </nav>
      ) : null}
    </section>
  );
}
