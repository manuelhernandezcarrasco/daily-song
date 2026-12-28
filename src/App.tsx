import { useCallback } from 'react';
import { MotionConfig } from 'framer-motion';
import { RefreshCw } from 'lucide-react';
import { useSongsData } from './hooks/useSongsData';
import { useOpenedGifts } from './hooks/useOpenedGifts';
import { useWelcome } from './hooks/useWelcome';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import { Header } from './components/Header';
import { EmptyQueueBanner } from './components/EmptyQueueBanner';
import { Carousel } from './components/Carousel';
import { FloatingHearts } from './components/FloatingHearts';
import { Welcome } from './components/Welcome';
import type { SongEntry } from './types/song';

export default function App() {
  const { data, songs, loading, error, refetch } = useSongsData();
  const { isOpened, openGift } = useOpenedGifts();
  const { showWelcome, finishWelcome } = useWelcome();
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
    <MotionConfig reducedMotion="user">
      <div
        className="app isolate flex min-h-dvh flex-col"
        data-banner={data.queueEmpty}
        inert={showWelcome}
      >
        <Header playlistUrl={data.playlistUrl} />

        <EmptyQueueBanner visible={data.queueEmpty} />

        <main className="flex flex-1 flex-col items-center justify-center">
          {loading ? (
            <div role="status" className="w-(--card-w) animate-pulse">
              <div className="h-(--card-h) rounded-(--card-radius) bg-white/8" />
              <p className="mt-3 pb-14 text-center text-sm font-medium text-white/70">
                Envolviendo tu canción...
              </p>
            </div>
          ) : error ? (
            <div className="mx-6 flex max-w-sm flex-col items-center gap-5 rounded-(--card-radius) bg-white/8 p-8 text-center">
              <p className="text-base font-medium text-white/85">{error}</p>
              <button
                type="button"
                onClick={refetch}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-spotify px-6 text-sm font-bold text-black transition hover:brightness-110 active:scale-95"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Reintentar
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

        <FloatingHearts playing={audioPlayer.isPlaying} />
      </div>

      {showWelcome ? <Welcome onDone={finishWelcome} /> : null}
    </MotionConfig>
  );
}
