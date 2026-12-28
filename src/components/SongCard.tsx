import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Disc3,
  ExternalLink,
  Headphones,
  Loader2,
  Pause,
  Play,
  Youtube,
} from 'lucide-react';
import type { SongEntry } from '../types/song';
import type { UseAudioPlayerResult } from '../hooks/useAudioPlayer';

interface SongCardProps {
  song: SongEntry;
  dateLabel: string;
  isToday: boolean;
  isActiveCard: boolean;
  audioPlayer: UseAudioPlayerResult;
}

function formatSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '0:00';
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function SongCard({
  song,
  dateLabel,
  isToday,
  isActiveCard,
  audioPlayer,
}: SongCardProps) {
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
  const currentTime = isThisSongActive ? audioPlayer.currentTime : 0;
  const duration = isThisSongActive ? audioPlayer.duration : 30;
  const progress = isThisSongActive ? audioPlayer.progress : 0;

  const handleTogglePlay = () => {
    if (!song.previewUrl) {
      return;
    }
    audioPlayer.toggle(song.date, song.previewUrl);
  };

  const handleSwitchToYoutube = () => {
    audioPlayer.pause();
    setMode('youtube');
  };

  const handleSwitchToPreview = () => {
    setMode('preview');
  };

  const handleSeekClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isThisSongActive) {
      if (song.previewUrl) {
        audioPlayer.play(song.date, song.previewUrl);
      }
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) {
      return;
    }
    const ratio = (e.clientX - rect.left) / rect.width;
    audioPlayer.seek(ratio);
  };

  return (
    <motion.article
      initial={{ opacity: 0, scale: 0.94, rotateY: -8 }}
      animate={{ opacity: 1, scale: 1, rotateY: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="flex h-[500px] w-full flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#181818] p-5 shadow-2xl shadow-black/50"
    >
      {/* Top media area: Album art OR YouTube player */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-neutral-400">
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-medium text-neutral-200">
            {isToday ? 'Hoy' : dateLabel}
          </span>
          {hasPreview && hasYoutube ? (
            <button
              type="button"
              onClick={
                mode === 'youtube' ? handleSwitchToPreview : handleSwitchToYoutube
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-neutral-200 transition hover:bg-white/10"
            >
              {mode === 'youtube' ? (
                <>
                  <Headphones className="h-3.5 w-3.5 text-[#1DB954]" />
                  <span>Preview 30s</span>
                </>
              ) : (
                <>
                  <Youtube className="h-3.5 w-3.5 text-red-400" />
                  <span>Completa (YouTube)</span>
                </>
              )}
            </button>
          ) : null}
        </div>

        {mode === 'youtube' && hasYoutube && isActiveCard ? (
          <div className="relative aspect-square w-full max-h-[220px] overflow-hidden rounded-2xl bg-black">
            <iframe
              title={`${song.title} - ${song.artist} (YouTube)`}
              src={`https://www.youtube.com/embed/${song.youtubeVideoId}?autoplay=1&rel=0`}
              className="h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="relative mx-auto aspect-square w-full max-w-[215px] overflow-hidden rounded-2xl bg-neutral-800 shadow-lg shadow-black/40">
            {song.coverUrl && !imageError ? (
              <img
                src={song.coverUrl}
                alt={`Portada de ${song.title}`}
                loading="lazy"
                onError={() => setImageError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-neutral-800 text-neutral-500">
                <Disc3 className="h-16 w-16" aria-hidden="true" />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Track metadata */}
      <div className="mt-3 min-w-0 text-left">
        <h2
          className="truncate text-lg font-bold tracking-tight text-white"
          title={song.title}
        >
          {song.title}
        </h2>
        <p className="truncate text-sm text-neutral-300" title={song.artist}>
          {song.artist}
        </p>
        {song.album ? (
          <p className="truncate text-xs text-neutral-500" title={song.album}>
            {song.album}
          </p>
        ) : null}
      </div>

      {/* Audio controls / Fallbacks */}
      <div className="mt-3 space-y-3">
        {hasPreview && mode === 'preview' ? (
          <div className="rounded-2xl bg-white/5 p-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isThisSongPlaying ? 'Pausar vista previa' : 'Reproducir vista previa'}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1DB954] text-black shadow-md shadow-[#1DB954]/20 transition hover:bg-[#1ed760] active:scale-95"
              >
                {isThisSongLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : isThisSongPlaying ? (
                  <Pause className="h-5 w-5 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
                )}
              </button>

              <div className="flex-1 space-y-1.5">
                <div
                  role="slider"
                  tabIndex={0}
                  aria-label="Progreso de reproducción"
                  aria-valuemin={0}
                  aria-valuemax={Math.round(duration)}
                  aria-valuenow={Math.round(currentTime)}
                  onClick={handleSeekClick}
                  className="group relative h-2 w-full cursor-pointer overflow-hidden rounded-full bg-white/15"
                >
                  <div
                    className="h-full rounded-full bg-[#1DB954] transition-[width] duration-100"
                    style={{ width: `${progress * 100}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] tabular-nums text-neutral-400">
                  <span>{formatSeconds(currentTime)}</span>
                  <span>{formatSeconds(duration)}</span>
                </div>
              </div>
            </div>

            {isThisSongActive && audioPlayer.error ? (
              <p className="mt-2 text-[11px] text-amber-300">
                {audioPlayer.error}
              </p>
            ) : null}
          </div>
        ) : !hasPreview && !hasYoutube && song.spotifyId ? (
          <div className="overflow-hidden rounded-xl">
            <iframe
              title={`Spotify embed - ${song.title}`}
              src={`https://open.spotify.com/embed/track/${song.spotifyId}?utm_source=generator&theme=0`}
              width="100%"
              height="80"
              className="border-0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
            />
          </div>
        ) : null}

        {/* Open in Spotify CTA */}
        {song.spotifyUrl ? (
          <a
            href={song.spotifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition hover:border-[#1DB954]/50 hover:bg-[#1DB954]/15 sm:text-sm"
          >
            <span>Abrir en Spotify</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        ) : null}
      </div>
    </motion.article>
  );
}
