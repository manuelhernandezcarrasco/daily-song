import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { Variants } from 'framer-motion';
import { Disc3, Headphones, Loader2, Pause, Play, Youtube } from 'lucide-react';
import type { SongEntry } from '../types/song';
import type { UseAudioPlayerResult } from '../hooks/useAudioPlayer';
import { SpotifyGlyph } from './icons';
import { Scrubber } from './Scrubber';

interface SongCardProps {
  song: SongEntry;
  isActiveCard: boolean;
  audioPlayer: UseAudioPlayerResult;
}

/** Longer titles get two smaller lines instead of being cut. */
const LONG_TITLE = 20;

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

/* Timed to surface while the gift doors (GiftCard) are still swinging open. */
const cover: Variants = {
  wrapped: { scale: 0.72, y: 44, filter: 'brightness(2.4) saturate(0.4)' },
  shown: {
    scale: 1,
    y: 0,
    filter: 'brightness(1) saturate(1)',
    transition: { duration: 1.25, delay: 0.5, ease: EASE_OUT },
  },
};

const details: Variants = {
  wrapped: {},
  shown: { transition: { delayChildren: 0.95, staggerChildren: 0.09 } },
};

const row: Variants = {
  wrapped: { opacity: 0, y: 18 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE_OUT } },
};

const actionClass =
  'flex h-11 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-white/10 px-2 text-[13px] font-bold transition hover:bg-white/18 active:scale-[0.97]';

export function SongCard({ song, isActiveCard, audioPlayer }: SongCardProps) {
  const hasPreview = Boolean(song.previewUrl);
  const hasYoutube = Boolean(song.youtubeVideoId);

  const [mode, setMode] = useState<'preview' | 'youtube'>(() =>
    hasPreview ? 'preview' : 'youtube',
  );
  const [imageError, setImageError] = useState(false);

  // When user swipes away from this card, reset YouTube mode so playback stops
  useEffect(() => {
    if (!isActiveCard && hasPreview && mode === 'youtube') {
      setMode('preview');
    }
  }, [isActiveCard, hasPreview, mode]);

  const isThisSongActive = audioPlayer.activeSongDate === song.date;
  const isThisSongPlaying = isThisSongActive && audioPlayer.isPlaying;
  const isThisSongLoading = isThisSongActive && audioPlayer.isLoading;
  const showYoutube = mode === 'youtube' && hasYoutube;
  const showPreview = hasPreview && mode === 'preview';
  const showSpotifyEmbed = !hasPreview && !hasYoutube && Boolean(song.spotifyId);

  const handleTogglePlay = () => {
    if (song.previewUrl) {
      audioPlayer.toggle(song.date, song.previewUrl);
    }
  };

  const handleToggleMode = () => {
    if (mode === 'youtube') {
      setMode('preview');
      return;
    }
    audioPlayer.pause();
    setMode('youtube');
  };

  return (
    <motion.article
      initial="wrapped"
      animate="shown"
      aria-label={`${song.title}, ${song.artist}`}
      className="card-surface @container absolute inset-0 flex flex-col overflow-hidden rounded-[var(--card-radius)] p-[var(--card-pad)]"
    >
      <motion.div variants={cover} className="aspect-square w-full shrink-0">
        {showYoutube && isActiveCard ? (
          <iframe
            title={`${song.title} - ${song.artist} (YouTube)`}
            src={`https://www.youtube.com/embed/${song.youtubeVideoId}?autoplay=1&rel=0`}
            className="h-full w-full rounded-[14px] border-0 bg-black"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <div
            className={`h-full w-full overflow-hidden rounded-[14px] bg-black/30 shadow-[0_16px_32px_-12px_rgb(0_0_0/0.7)] transition-transform duration-700 ease-[cubic-bezier(0.34,1.4,0.5,1)] ${
              isThisSongPlaying ? 'scale-[1.025]' : 'scale-100'
            }`}
          >
            {song.coverUrl && !imageError ? (
              <img
                src={song.coverUrl}
                alt={`Portada de ${song.album || song.title}`}
                loading="lazy"
                draggable={false}
                onError={() => setImageError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-white/40">
                <Disc3 className="h-20 w-20" strokeWidth={1.25} aria-hidden="true" />
              </div>
            )}
          </div>
        )}
      </motion.div>

      <motion.div
        variants={details}
        className="flex min-h-0 flex-1 flex-col justify-between pt-3"
      >
        {showSpotifyEmbed ? (
          <motion.div variants={row} className="overflow-hidden rounded-xl">
            <h2 className="sr-only">{`${song.title}, ${song.artist}`}</h2>
            <iframe
              title={`Spotify embed - ${song.title}`}
              src={`https://open.spotify.com/embed/track/${song.spotifyId}?utm_source=generator&theme=0`}
              width="100%"
              height="80"
              className="block border-0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
            />
          </motion.div>
        ) : (
          <motion.div variants={row} className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <h2
                className={`font-extrabold tracking-tight ${
                  song.title.length > LONG_TITLE
                    ? 'line-clamp-2 text-[17px] leading-5'
                    : 'truncate text-[22px] leading-7'
                }`}
                title={song.title}
              >
                {song.title}
              </h2>
              <p
                className="truncate text-sm font-medium leading-5 text-white/75"
                title={song.album ? `${song.artist} · ${song.album}` : song.artist}
              >
                {song.artist}
                {song.album ? <span className="text-white/60"> · {song.album}</span> : null}
              </p>
            </div>

            {showPreview ? (
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isThisSongPlaying ? 'Pausar vista previa' : 'Reproducir vista previa'}
                className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-spotify text-black shadow-[0_8px_20px_-6px_rgb(0_0_0/0.6)] transition hover:scale-105 hover:brightness-110 active:scale-90"
              >
                {isThisSongLoading ? (
                  <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
                ) : isThisSongPlaying ? (
                  <Pause className="h-6 w-6 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="ml-0.5 h-6 w-6 fill-current" aria-hidden="true" />
                )}
              </button>
            ) : null}
          </motion.div>
        )}

        {showPreview ? (
          <motion.div variants={row}>
            <Scrubber
              currentTime={isThisSongActive ? audioPlayer.currentTime : 0}
              duration={isThisSongActive ? audioPlayer.duration : 30}
              progress={isThisSongActive ? audioPlayer.progress : 0}
              isActive={isThisSongActive}
              error={isThisSongActive ? audioPlayer.error : null}
              onStart={handleTogglePlay}
              onSeek={audioPlayer.seek}
            />
          </motion.div>
        ) : showYoutube ? (
          <p className="text-[13px] font-medium text-white/70">
            Canción completa en YouTube
          </p>
        ) : null}

        <motion.div variants={row} className="flex gap-2">
          {hasPreview && hasYoutube ? (
            <button type="button" onClick={handleToggleMode}
              aria-label={showYoutube ? 'Volver al preview de 30 segundos' : 'Escuchar completa en YouTube'}
              className={`${actionClass} flex-1`}>
              {showYoutube ? (
                <Headphones className="hidden @min-[260px]:block h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              ) : (
                <Youtube className="hidden @min-[260px]:block h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              )}
              {showYoutube ? (
                'Preview 30 s'
              ) : (
                <span>
                  <span className="hidden @min-[350px]:inline">Canción completa</span>
                  <span className="@min-[350px]:hidden">Completa</span>
                </span>
              )}
            </button>
          ) : null}
          {song.spotifyUrl ? (
            <a
              href={song.spotifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`${actionClass} flex-[1.35]`}
            >
              <SpotifyGlyph className="hidden @min-[260px]:block h-[18px] w-[18px] shrink-0 text-spotify" />
              Abrir en Spotify
            </a>
          ) : null}
        </motion.div>
      </motion.div>
    </motion.article>
  );
}
