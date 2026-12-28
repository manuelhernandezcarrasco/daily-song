import { useCallback } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { useSongsData } from './hooks/useSongsData';
import { useOpenedGifts } from './hooks/useOpenedGifts';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import { Header } from './components/Header';
import { EmptyQueueBanner } from './components/EmptyQueueBanner';
import { Carousel } from './components/Carousel';
import type { SongEntry } from './types/song';

export default function App() {
  const { data, songs, loading, error, refetch } = useSongsData();
  const { isOpened, openGift } = useOpenedGifts();
  const audioPlayer = useAudioPlayer();

  const handleOpenGift = useCallback(
    (song: SongEntry) => {
      openGift(song.date);
      if (song.previewUrl) {
        audioPlayer.play(song.date, song.previewUrl);
      }
    },
    [openGift, audioPlayer],
  );

  return (
    <div className="flex min-h-dvh flex-col bg-[#121212] text-white">
      <Header playlistUrl={data.playlistUrl} />

      <EmptyQueueBanner visible={data.queueEmpty} />

      <main className="flex flex-1 flex-col items-center justify-center">
        {loading ? (
          <div className="flex flex-col items-center gap-3 py-16 text-neutral-400">
            <Loader2 className="h-8 w-8 animate-spin text-[#1DB954]" />
            <p className="text-sm">Cargando regalos...</p>
          </div>
        ) : error ? (
          <div className="mx-4 flex max-w-sm flex-col items-center gap-4 rounded-2xl border border-white/10 bg-[#181818] p-6 text-center">
            <p className="text-sm text-neutral-300">{error}</p>
            <button
              type="button"
              onClick={refetch}
              className="inline-flex items-center gap-2 rounded-full bg-[#1DB954] px-4 py-2 text-xs font-semibold text-black transition hover:bg-[#1ed760]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reintentar</span>
            </button>
          </div>
        ) : (
          <Carousel
            songs={songs}
            isOpened={isOpened}
            onOpenGift={handleOpenGift}
            audioPlayer={audioPlayer}
          />
        )}
      </main>
    </div>
  );
}
