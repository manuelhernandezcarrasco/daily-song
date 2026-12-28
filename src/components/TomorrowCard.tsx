import { Clock, HelpCircle } from 'lucide-react';
import { useMadridCountdown } from '../hooks/useMadridCountdown';

export function TomorrowCard() {
  const { formatted } = useMadridCountdown();

  return (
    <div className="flex h-[500px] w-full flex-col items-center justify-between overflow-hidden rounded-3xl border border-dashed border-white/15 bg-gradient-to-b from-[#1a1a1a] to-[#131313] p-6 text-center shadow-2xl shadow-black/40">
      <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-neutral-300">
        <Clock className="h-3.5 w-3.5 text-[#1DB954]" aria-hidden="true" />
        <span>Mañana</span>
      </div>

      <div className="flex flex-col items-center gap-5">
        <div className="flex h-28 w-28 items-center justify-center rounded-3xl border border-white/10 bg-white/5">
          <HelpCircle
            className="h-14 w-14 text-neutral-400"
            aria-hidden="true"
          />
        </div>

        <div className="space-y-1.5">
          <h2 className="text-xl font-bold tracking-tight text-white">
            Próximo regalo
          </h2>
          <p className="max-w-[230px] text-sm text-neutral-400">
            Disponible a las 00:00 (hora de España)
          </p>
        </div>
      </div>

      <div className="w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-3.5">
        <p className="text-[11px] uppercase tracking-wider text-neutral-400">
          Cuenta regresiva
        </p>
        <p
          className="mt-1 font-mono text-2xl font-bold tracking-widest text-[#1ed760] tabular-nums"
          aria-live="polite"
        >
          {formatted}
        </p>
      </div>
    </div>
  );
}
