import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bow } from './GiftCard';
import { HEART_PATH, HeartGlyph } from './icons';

interface WelcomeProps {
  onDone: () => void;
}

interface Note {
  title: string;
  body: string;
  action: string;
  art: ReactNode;
}

const NOTES: Note[] = [
  {
    title: 'Hola, Mine',
    body: 'Estas son tus canciones. Las fui guardando para ti, una para cada día.',
    action: 'Siguiente',
    art: <HeartGlyph className="heartbeat w-36 text-love-deep" />,
  },
  {
    title: 'Cada día, un regalo',
    body: 'A medianoche aparece una canción nueva. Toca el regalo para abrirla y escucharla.',
    action: 'Siguiente',
    art: <MiniGift />,
  },
  {
    title: 'Todas se quedan aquí',
    body: 'Desliza para volver a las de otros días. La de hoy ya te está esperando.',
    action: 'Ver mi regalo',
    art: <MiniCarousel />,
  },
];

const HEART_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${HEART_PATH}"/></svg>`,
)}")`;

function MiniGift() {
  return (
    <span className="mini-gift relative block h-32 w-32">
      <span className="paper absolute inset-0 overflow-hidden rounded-2xl" data-pattern="2" />
      <span className="ribbon-v absolute inset-y-0 left-1/2 -ml-2 w-4" />
      <span className="ribbon-h absolute inset-x-0 top-1/2 -mt-2 h-4" />
      <span className="absolute left-1/2 top-1/2 w-24 -translate-x-1/2 -translate-y-[40%]">
        <Bow />
      </span>
    </span>
  );
}

function MiniCarousel() {
  return (
    <span className="mini-carousel flex items-center gap-3">
      {['1', '2', '3', '0', '1'].map((pattern, index) => (
        <span
          key={index}
          className="relative flex h-28 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl"
        >
          <span className="paper absolute inset-0" data-pattern={pattern} />
          <HeartGlyph className="relative w-9 text-[#fbf8f1]" />
        </span>
      ))}
    </span>
  );
}

/** First visit: notes on wrapping paper, then a heart cut-out opens onto the app. */
export function Welcome({ onDone }: WelcomeProps) {
  const [step, setStep] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const note = NOTES[step];
  const isLast = step === NOTES.length - 1;

  useEffect(() => {
    dialogRef.current?.focus({ preventScroll: true });
  }, []);

  const advance = () => {
    if (isLast) {
      setLeaving(true);
    } else {
      setStep(step + 1);
    }
  };

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Bienvenida"
      data-leaving={leaving}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setLeaving(true);
        }
      }}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) {
          onDone();
        }
      }}
      style={{ '--heart-mask': HEART_MASK } as CSSProperties}
      className="welcome fixed inset-0 z-40 overflow-hidden outline-none"
    >
      <div className="welcome-content flex h-full flex-col items-center justify-center gap-7 px-6">
        <div className="relative h-[min(388px,100dvh-224px)] w-full max-w-[330px]">
          {/* Notes still waiting underneath */}
          {NOTES.slice(step + 1).map((next, index) => (
            <span
              key={next.title}
              aria-hidden="true"
              className="absolute inset-0 rounded-[26px] bg-[#eee6d8] shadow-[0_14px_24px_-10px_rgb(0_0_0/0.4)] transition-transform duration-500"
              style={{
                transform: `rotate(${index === 0 ? 3.5 : -4}deg)`,
                zIndex: -index,
              }}
            />
          ))}

          <AnimatePresence initial={false}>
            <motion.div
              key={step}
              aria-live="polite"
              initial={{ rotate: 3.5 }}
              animate={{ rotate: 0, x: 0 }}
              exit={{ x: '-130%', rotate: -16, zIndex: 10 }}
              transition={{ duration: 0.5, ease: [0.3, 0.05, 0.2, 1] }}
              drag="x"
              dragSnapToOrigin
              dragElastic={0.6}
              dragConstraints={{ left: 0, right: 0 }}
              onDragEnd={(_, info) => {
                if (info.offset.x < -60) {
                  advance();
                }
              }}
              className="absolute inset-0 z-[1] flex cursor-grab flex-col items-center overflow-hidden rounded-[26px] bg-[#fbf8f1] px-7 pb-8 pt-5 text-center text-[#2b0f17] shadow-[0_24px_40px_-16px_rgb(0_0_0/0.55)] active:cursor-grabbing"
            >
              <span className="h-3.5 w-3.5 shrink-0 rounded-full bg-love-deep ring-[3px] ring-black/10" />
              <div
                aria-hidden="true"
                className="flex w-full flex-1 items-center justify-center"
              >
                {note.art}
              </div>
              <h2
                className={`text-balance font-extrabold leading-none tracking-tight ${
                  step === 0 ? 'text-[42px]' : 'text-[27px]'
                }`}
              >
                {note.title}
              </h2>
              <p className="mt-3 text-balance text-base font-medium leading-6 text-[#6b4a52]">
                {note.body}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex w-full max-w-[330px] flex-col items-center gap-5">
          <div className="flex gap-2" role="img" aria-label={`Paso ${step + 1} de ${NOTES.length}`}>
            {NOTES.map((item, index) => (
              <HeartGlyph
                key={item.title}
                className={`w-4 transition ${
                  index === step ? 'scale-125 text-[#fbf8f1]' : 'text-[#fbf8f1]/40'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={advance}
            className="h-[52px] w-full rounded-full bg-[#2b0f17] text-base font-bold text-[#fbf8f1] transition hover:bg-[#3a1520] active:scale-[0.97]"
          >
            {note.action}
          </button>
          <button
            type="button"
            onClick={() => setLeaving(true)}
            className={`-mt-2 h-11 px-5 text-sm font-bold text-[#fbf8f1] ${
              isLast ? 'invisible' : ''
            }`}
          >
            Saltar
          </button>
        </div>
      </div>
    </div>
  );
}
