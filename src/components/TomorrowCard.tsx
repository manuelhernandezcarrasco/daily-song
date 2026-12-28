import { motion } from 'framer-motion';
import { useMadridCountdown } from '../hooks/useMadridCountdown';

const DAY_SECONDS = 86_400;
const RING_RADIUS = 46;

function RollingDigits({ value }: { value: number }) {
  return (
    <span className="flex justify-center overflow-hidden">
      {String(value)
        .padStart(2, '0')
        .split('')
        .map((digit, index) => (
          <motion.span
            key={`${index}-${digit}`}
            initial={{ y: '-70%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          >
            {digit}
          </motion.span>
        ))}
    </span>
  );
}

export function TomorrowCard() {
  const { hours, minutes, seconds, formatted } = useMadridCountdown();
  const remaining = hours * 3600 + minutes * 60 + seconds;
  const elapsed = Math.min(1, Math.max(0, 1 - remaining / DAY_SECONDS));
  const units = [
    { label: 'horas', value: hours },
    { label: 'min', value: minutes },
    { label: 'seg', value: seconds },
  ];

  return (
    <article className="card-surface absolute inset-0 flex flex-col overflow-hidden rounded-[var(--card-radius)] p-[var(--card-pad)]">
      <div className="relative aspect-square w-full shrink-0 overflow-hidden rounded-[14px]">
        <div data-pattern="0" className="paper absolute -inset-(--card-pad)" />
        {/* The ring fills up as the day goes by in Madrid */}
        <svg viewBox="0 0 100 100" className="absolute inset-[17%]" aria-hidden="true">
          <circle cx="50" cy="50" r={RING_RADIUS} fill="var(--deep)" />
          <circle
            cx="50"
            cy="50"
            r={RING_RADIUS}
            fill="none"
            stroke="#fff"
            strokeOpacity="0.12"
            strokeWidth="2.5"
          />
          <circle
            cx="50"
            cy="50"
            r={RING_RADIUS}
            fill="none"
            stroke="var(--color-spotify)"
            strokeWidth="2.5"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={`${elapsed} 1`}
            transform="rotate(-90 50 50)"
          />
        </svg>
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center text-[calc(var(--card-w)*0.34)] font-black leading-none"
        >
          ?
        </span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col justify-between pt-3">
        <div>
          <h2 className="text-[22px] font-extrabold leading-7 tracking-tight">
            Próximo regalo
          </h2>
          <p className="text-sm font-medium leading-5 text-white/75">
            A las 00:00, hora de España
          </p>
        </div>

        <div
          role="timer"
          aria-label={`Faltan ${formatted}`}
          className="grid grid-cols-3 gap-2"
        >
          {units.map((unit) => (
            <div
              key={unit.label}
              aria-hidden="true"
              className="flex h-[92px] flex-col items-center justify-center rounded-2xl bg-white/8"
            >
              <span className="text-[38px] font-extrabold leading-none tracking-tight tabular-nums">
                <RollingDigits value={unit.value} />
              </span>
              <span className="mt-1.5 text-xs font-medium text-white/70">{unit.label}</span>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
