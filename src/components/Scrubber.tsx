import { useRef } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';

interface ScrubberProps {
  currentTime: number;
  duration: number;
  progress: number;
  isActive: boolean;
  error: string | null;
  onStart: () => void;
  onSeek: (ratio: number) => void;
}

function formatSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '0:00';
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

const KEY_STEP_SECONDS = 5;

export function Scrubber({
  currentTime,
  duration,
  progress,
  isActive,
  error,
  onStart,
  onSeek,
}: ScrubberProps) {
  const draggingRef = useRef(false);

  const seekToPointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width > 0) {
      onSeek((event.clientX - rect.left) / rect.width);
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!isActive) {
      return;
    }
    draggingRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    seekToPointer(event);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const direction =
      event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!direction || !isActive || duration <= 0) {
      return;
    }
    event.preventDefault();
    onSeek((currentTime + direction * KEY_STEP_SECONDS) / duration);
  };

  return (
    <div>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Progreso de reproducción"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(currentTime)}
        aria-valuetext={`${formatSeconds(currentTime)} de ${formatSeconds(duration)}`}
        onClick={isActive ? undefined : onStart}
        onPointerDown={handlePointerDown}
        onPointerMove={(event) => {
          if (draggingRef.current) {
            seekToPointer(event);
          }
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
        onKeyDown={handleKeyDown}
        className="group relative flex h-5 cursor-pointer touch-none items-center rounded-full"
      >
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/22">
          <div
            className="h-full origin-left rounded-full bg-white transition-[transform,background-color] duration-200 ease-linear group-hover:bg-spotify"
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
        <span
          className={`absolute h-3 w-3 -translate-x-1/2 rounded-full bg-white shadow transition-[left,opacity] duration-200 ease-linear ${
            isActive ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ left: `${progress * 100}%` }}
        />
      </div>
      {error ? (
        <p role="alert" className="truncate text-xs font-medium text-amber-200">
          {error}
        </p>
      ) : (
        <div className="flex justify-between text-xs font-medium tabular-nums text-white/70">
          <span>{formatSeconds(currentTime)}</span>
          <span>{formatSeconds(duration)}</span>
        </div>
      )}
    </div>
  );
}
