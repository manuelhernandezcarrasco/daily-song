import { useCallback, useEffect, useState } from 'react';
import type { SongEntry, SongsData } from '../types/song';

const FALLBACK_DATA: SongsData = {
  playlistUrl: '',
  timezone: 'Europe/Madrid',
  queueEmpty: false,
  songs: [],
};

interface UseSongsDataResult {
  data: SongsData;
  songs: SongEntry[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

function normalizeSongsData(raw: unknown): SongsData {
  if (!raw || typeof raw !== 'object') {
    return FALLBACK_DATA;
  }

  const record = raw as Partial<SongsData>;
  const songs = Array.isArray(record.songs)
    ? record.songs.filter(
        (item): item is SongEntry =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof item.date === 'string' &&
          typeof item.title === 'string' &&
          typeof item.artist === 'string',
      )
    : [];

  return {
    playlistUrl: typeof record.playlistUrl === 'string' ? record.playlistUrl : '',
    timezone: typeof record.timezone === 'string' ? record.timezone : 'Europe/Madrid',
    queueEmpty: Boolean(record.queueEmpty),
    songs,
  };
}

export function useSongsData(): UseSongsDataResult {
  const [data, setData] = useState<SongsData>(FALLBACK_DATA);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState<number>(0);

  const refetch = useCallback(() => {
    setReloadToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const url = `${import.meta.env.BASE_URL}data/songs.json`;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(url, {
          signal: controller.signal,
          cache: 'no-cache',
        });

        if (!response.ok) {
          throw new Error(`No se pudo cargar songs.json (HTTP ${response.status})`);
        }

        const json: unknown = await response.json();
        setData(normalizeSongsData(json));
      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : 'No se pudieron cargar las canciones.';
        setError(message);
        setData(FALLBACK_DATA);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      controller.abort();
    };
  }, [reloadToken]);

  return {
    data,
    songs: data.songs,
    loading,
    error,
    refetch,
  };
}
