import { useCallback, useEffect, useRef, useState } from 'react';

const FADE_IN_DURATION_MS = 650;

export interface UseAudioPlayerResult {
  activeSongDate: string | null;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  progress: number;
  error: string | null;
  play: (songDate: string, previewUrl: string) => void;
  pause: () => void;
  toggle: (songDate: string, previewUrl: string) => void;
  seek: (ratio: number) => void;
  stop: () => void;
}

export function useAudioPlayer(): UseAudioPlayerResult {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeFrameRef = useRef<number | null>(null);
  const activeUrlRef = useRef<string | null>(null);

  const [activeSongDate, setActiveSongDate] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(30);
  const [error, setError] = useState<string | null>(null);

  const cancelFade = useCallback(() => {
    if (fadeFrameRef.current !== null) {
      window.cancelAnimationFrame(fadeFrameRef.current);
      fadeFrameRef.current = null;
    }
  }, []);

  const startFadeIn = useCallback(
    (audio: HTMLAudioElement) => {
      cancelFade();
      audio.volume = 0.05;
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const ratio = Math.min(1, elapsed / FADE_IN_DURATION_MS);
        audio.volume = 0.05 + 0.95 * ratio;

        if (ratio < 1 && !audio.paused) {
          fadeFrameRef.current = window.requestAnimationFrame(step);
        } else {
          fadeFrameRef.current = null;
        }
      };

      fadeFrameRef.current = window.requestAnimationFrame(step);
    },
    [cancelFade],
  );

  const getAudioElement = useCallback((): HTMLAudioElement => {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.crossOrigin = 'anonymous';
      audioRef.current = audio;
    }
    return audioRef.current;
  }, []);

  useEffect(() => {
    const audio = getAudioElement();

    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
      setIsLoading(false);
    };

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const handlePlaying = () => {
      setIsPlaying(true);
      setIsLoading(false);
      setError(null);
    };

    const handleWaiting = () => {
      setIsLoading(true);
    };

    const handlePause = () => {
      setIsPlaying(false);
      setIsLoading(false);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      audio.currentTime = 0;
    };

    const handleError = () => {
      setIsPlaying(false);
      setIsLoading(false);
      setError('No se pudo reproducir la vista previa.');
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('playing', handlePlaying);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      cancelFade();
      audio.pause();
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('playing', handlePlaying);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
    };
  }, [cancelFade, getAudioElement]);

  const play = useCallback(
    (songDate: string, previewUrl: string) => {
      if (!previewUrl) {
        return;
      }

      const audio = getAudioElement();
      setError(null);

      const isDifferentTrack = activeUrlRef.current !== previewUrl;
      if (isDifferentTrack) {
        cancelFade();
        audio.pause();
        audio.src = previewUrl;
        audio.currentTime = 0;
        activeUrlRef.current = previewUrl;
        setCurrentTime(0);
        setDuration(30);
        setIsLoading(true);
      }

      setActiveSongDate(songDate);

      // Trigger play synchronously inside the user gesture handler for mobile browsers
      startFadeIn(audio);
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err: unknown) => {
          cancelFade();
          setIsPlaying(false);
          setIsLoading(false);
          if (err instanceof DOMException && err.name === 'AbortError') {
            return;
          }
          setError('Toca el botón de reproducir para escuchar la vista previa.');
        });
      }
    },
    [cancelFade, getAudioElement, startFadeIn],
  );

  const pause = useCallback(() => {
    const audio = audioRef.current;
    cancelFade();
    if (audio && !audio.paused) {
      audio.pause();
    }
    setIsPlaying(false);
  }, [cancelFade]);

  const toggle = useCallback(
    (songDate: string, previewUrl: string) => {
      if (activeSongDate === songDate && isPlaying) {
        pause();
      } else {
        play(songDate, previewUrl);
      }
    },
    [activeSongDate, isPlaying, pause, play],
  );

  const seek = useCallback((ratio: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) {
      return;
    }
    const clamped = Math.max(0, Math.min(1, ratio));
    const nextTime = clamped * audio.duration;
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  }, []);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    cancelFade();
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    activeUrlRef.current = null;
    setActiveSongDate(null);
    setIsPlaying(false);
    setIsLoading(false);
    setCurrentTime(0);
    setError(null);
  }, [cancelFade]);

  const progress = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;

  return {
    activeSongDate,
    isPlaying,
    isLoading,
    currentTime,
    duration,
    progress,
    error,
    play,
    pause,
    toggle,
    seek,
    stop,
  };
}
