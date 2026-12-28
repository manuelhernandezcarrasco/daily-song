import { motion } from 'framer-motion';
import { Gift, Sparkles } from 'lucide-react';

interface GiftCardProps {
  dateLabel: string;
  isToday: boolean;
  onOpen: () => void;
}

export function GiftCard({ dateLabel, isToday, onOpen }: GiftCardProps) {
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      aria-label={`Abrir regalo de ${dateLabel}`}
      className="group relative flex h-[500px] w-full cursor-pointer flex-col items-center justify-between overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[#1f2922] via-[#181818] to-[#141414] p-6 text-center shadow-2xl shadow-black/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1DB954]"
    >
      {/* Subtle decorative ribbons */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-1/2 w-10 -translate-x-1/2 bg-[#1DB954]/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 h-10 -translate-y-1/2 bg-[#1DB954]/10"
      />

      {/* Top badge */}
      <div className="relative z-10 flex items-center gap-1.5 rounded-full border border-[#1DB954]/30 bg-[#1DB954]/15 px-3 py-1 text-xs font-medium text-[#1ed760]">
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{isToday ? 'Regalo de hoy' : `Regalo del ${dateLabel}`}</span>
      </div>

      {/* Center gift icon */}
      <div className="relative z-10 flex flex-col items-center gap-5">
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          className="flex h-28 w-28 items-center justify-center rounded-3xl border border-[#1DB954]/30 bg-[#1DB954]/20 shadow-lg shadow-[#1DB954]/20 transition-colors group-hover:bg-[#1DB954]/30"
        >
          <Gift className="h-14 w-14 text-[#1ed760]" aria-hidden="true" />
        </motion.div>

        <div className="space-y-1.5">
          <h2 className="text-xl font-bold tracking-tight text-white">
            {isToday ? 'Tu canción del día' : 'Regalo sin abrir'}
          </h2>
          <p className="max-w-[230px] text-sm text-neutral-400">
            Toca para abrir el regalo y descubrir qué canción te espera.
          </p>
        </div>
      </div>

      {/* Bottom CTA */}
      <div className="relative z-10 w-full">
        <span className="inline-flex w-full items-center justify-center rounded-full bg-[#1DB954] px-5 py-3 text-sm font-semibold text-black shadow-md shadow-[#1DB954]/25 transition group-hover:bg-[#1ed760]">
          Toca para abrir
        </span>
      </div>
    </motion.button>
  );
}
