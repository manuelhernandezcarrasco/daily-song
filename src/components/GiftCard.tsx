import { useId } from 'react';
import { motion } from 'framer-motion';
import type { Variants } from 'framer-motion';
import { getDateSeed } from '../lib/dates';

interface GiftCardProps {
  date: string;
  dateLabel: string;
  isToday: boolean;
  onOpen: (card: HTMLElement) => void;
}

const PATTERN_COUNT = 4;
const PULL = [0.5, 0, 0.75, 0] as const;
const SWING = [0.3, 0.05, 0.2, 1] as const;

/*
 * Opening order: the bow comes undone, the ribbon slips away, then both paper
 * doors swing out over the song card that is already mounted underneath.
 */
const card: Variants = {
  rest: { scale: 1 },
  hover: { scale: 1.012 },
  tap: { scale: 0.965 },
  open: {
    scale: [null, 1.03, 1],
    opacity: [1, 1, 0],
    transition: {
      scale: { duration: 0.7, times: [0, 0.4, 1] },
      opacity: { duration: 1.5, times: [0, 0.84, 1] },
    },
  },
};

const loop: Variants = {
  rest: { scale: 1, rotate: 0 },
  hover: { scale: 1.08, rotate: 4 },
  tap: { scale: 1.16, rotate: -7 },
  open: {
    scale: [null, 1.22, 0],
    rotate: -24,
    transition: { duration: 0.4, times: [0, 0.3, 1], ease: 'easeIn' },
  },
};

const tail: Variants = {
  rest: { scaleY: 1, y: 0, opacity: 1 },
  tap: { scaleY: 0.9 },
  open: {
    scaleY: [null, 1.5, 1.3],
    y: [null, 12, 240],
    opacity: [1, 1, 0],
    transition: { duration: 0.8, times: [0, 0.35, 1], ease: 'easeIn' },
  },
};

const knot: Variants = {
  rest: { scale: 1 },
  tap: { scale: 1.12 },
  open: { scale: 0, transition: { duration: 0.18, delay: 0.32 } },
};

const ribbonV: Variants = {
  rest: { scaleY: 1 },
  open: { scaleY: 0, transition: { duration: 0.34, delay: 0.24, ease: PULL } },
};

const ribbonH: Variants = {
  rest: { scaleX: 1 },
  open: { scaleX: 0, transition: { duration: 0.34, delay: 0.24, ease: PULL } },
};

const tag: Variants = {
  rest: { y: 0, rotate: 0, opacity: 1 },
  hover: { y: -3, rotate: 1.5 },
  open: {
    y: 130,
    rotate: 14,
    opacity: [1, 1, 0],
    transition: { duration: 0.5, delay: 0.06, ease: 'easeIn' },
  },
};

const door = (direction: 1 | -1): Variants => ({
  rest: { rotateY: 0 },
  open: {
    rotateY: direction * 128,
    transition: { duration: 1.08, delay: 0.44, ease: SWING },
  },
});

const doors = [
  { side: 'left', variants: door(-1) },
  { side: 'right', variants: door(1) },
] as const;

export function Bow() {
  // Gradients read this card's ribbon colours, so ids must differ per card
  const id = useId();
  const loopFill = `url(#${id}-loop)`;
  const tailFill = `url(#${id}-tail)`;
  const half = (
    <>
      <motion.path
        variants={tail}
        style={{ originX: 1, originY: 0 }}
        d="M97 62C88 92 70 116 50 138l16-3 8 13c17-24 29-52 33-82Z"
        fill={tailFill}
      />
      <motion.g variants={loop} style={{ originX: 1, originY: 0.55 }}>
        <path
          d="M101 60C82 18 34-2 14 22 0 42 10 84 34 88c26 4 52-14 67-28Z"
          fill={loopFill}
        />
        <path
          d="M94 59C76 38 46 24 32 36c-11 11-4 34 10 36 18 2 38-5 52-13Z"
          fill="var(--ribbon-dark)"
        />
        <path
          d="M94 59C76 38 46 24 32 36c18-3 42 8 62 23Z"
          fill="#000"
          opacity="0.22"
        />
      </motion.g>
    </>
  );

  return (
    <svg
      viewBox="0 0 200 150"
      className="idle-bow w-full overflow-visible drop-shadow-[0_10px_12px_rgb(0_0_0/0.35)]"
      style={{ transformOrigin: '50% 40%' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}-loop`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--ribbon-light)" />
          <stop offset="0.6" stopColor="var(--ribbon)" />
          <stop offset="1" stopColor="var(--ribbon-dark)" />
        </linearGradient>
        <linearGradient id={`${id}-tail`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--ribbon-dark)" />
          <stop offset="0.4" stopColor="var(--ribbon)" />
          <stop offset="1" stopColor="var(--ribbon-light)" />
        </linearGradient>
      </defs>
      <g>{half}</g>
      <g transform="translate(200 0) scale(-1 1)">{half}</g>
      <motion.rect
        variants={knot}
        x="84"
        y="44"
        width="32"
        height="33"
        rx="11"
        fill={loopFill}
      />
    </svg>
  );
}

export function GiftCard({ date, dateLabel, isToday, onOpen }: GiftCardProps) {
  const pattern = getDateSeed(date) % PATTERN_COUNT;

  return (
    <motion.button
      type="button"
      onClick={(event) => onOpen(event.currentTarget)}
      variants={card}
      initial="rest"
      animate="rest"
      whileHover="hover"
      whileTap="tap"
      exit="open"
      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
      aria-label={`Abrir regalo de ${dateLabel}`}
      className="absolute inset-0 z-10 cursor-pointer rounded-[var(--card-radius)] [perspective:1100px]"
    >
      {/* Paper: two doors that share one continuous pattern */}
      {doors.map(({ side, variants }) => {
        const isLeft = side === 'left';
        const outerCorners = isLeft
          ? 'rounded-l-[var(--card-radius)]'
          : 'rounded-r-[var(--card-radius)]';
        const innerCorners = isLeft
          ? 'rounded-r-[var(--card-radius)]'
          : 'rounded-l-[var(--card-radius)]';

        return (
          <motion.span
            key={side}
            variants={variants}
            style={{ originX: isLeft ? 0 : 1 }}
            className={`absolute inset-y-0 w-1/2 [transform-style:preserve-3d] ${
              isLeft ? 'left-0' : 'right-0'
            }`}
          >
            <span
              className={`absolute inset-0 overflow-hidden [backface-visibility:hidden] ${outerCorners}`}
            >
              <span
                data-pattern={pattern}
                className={`paper absolute inset-y-0 w-[200%] ${
                  isLeft ? 'left-0' : 'right-0'
                }`}
              />
            </span>
            <span
              className={`absolute inset-0 bg-(--paper-back) [backface-visibility:hidden] [transform:rotateY(180deg)] ${innerCorners}`}
            />
          </motion.span>
        );
      })}

      {/* Ribbon: four strips that slip out from the knot */}
      <motion.span
        variants={ribbonV}
        style={{ originY: 0 }}
        className="ribbon-v absolute left-1/2 top-0 -ml-[17px] h-[calc(var(--card-w)/2)] w-[34px]"
      />
      <motion.span
        variants={ribbonV}
        style={{ originY: 1 }}
        className="ribbon-v absolute bottom-0 left-1/2 top-[calc(var(--card-w)/2)] -ml-[17px] w-[34px]"
      />
      <motion.span
        variants={ribbonH}
        style={{ originX: 0 }}
        className="ribbon-h absolute left-0 top-[calc(var(--card-w)/2-17px)] h-[34px] w-1/2"
      />
      <motion.span
        variants={ribbonH}
        style={{ originX: 1 }}
        className="ribbon-h absolute right-0 top-[calc(var(--card-w)/2-17px)] h-[34px] w-1/2"
      />

      {/* Gift tag */}
      <motion.span
        variants={tag}
        className="absolute inset-x-0 bottom-[30px] flex justify-center"
      >
        <span className="idle-tag relative w-[76%] origin-top rounded-2xl bg-[#fbf8f1] px-4 pb-4 pt-7 text-center text-[#17150f] shadow-[0_14px_24px_-8px_rgb(0_0_0/0.55)]">
          <span className="absolute left-1/2 top-2.5 h-3 w-3 -translate-x-1/2 rounded-full bg-black/60 ring-[3px] ring-black/10" />
          <span className="block text-[21px] font-extrabold leading-tight tracking-tight">
            {isToday ? 'Tu canción de hoy' : 'Regalo sin abrir'}
          </span>
          <span className="mt-1 block text-sm font-medium text-[#5b5648]">
            Toca para abrir
          </span>
        </span>
      </motion.span>

      <span className="absolute left-1/2 top-[calc(var(--card-w)/2)] w-[62%] -translate-x-1/2 -translate-y-[40%]">
        <Bow />
      </span>
    </motion.button>
  );
}
