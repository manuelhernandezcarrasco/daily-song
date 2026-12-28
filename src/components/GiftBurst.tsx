import { useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import type { PaletteStyle } from '../lib/coverPalette';

export interface BurstOrigin {
  id: number;
  x: number;
  y: number;
  palette: PaletteStyle;
}

interface GiftBurstProps {
  origin: BurstOrigin;
  onDone: () => void;
}

const PIECE_COUNT = 34;
const COLORS = [
  'var(--accent)',
  'var(--ribbon-light)',
  'var(--ribbon)',
  'var(--paper-back)',
  '#1ed760',
];

/** Light and paper scraps, drawn above the carousel so its edges never clip them. */
export function GiftBurst({ origin, onDone }: GiftBurstProps) {
  const reduceMotion = useReducedMotion();
  const pieces = useMemo(
    () =>
      Array.from({ length: PIECE_COUNT }, (_, index) => {
        const angle = (index / PIECE_COUNT) * Math.PI * 2 + Math.random() * 0.4;
        const distance = 110 + Math.random() * 190;
        const x = Math.cos(angle) * distance;
        const y = Math.sin(angle) * distance - 70;
        return {
          x,
          y,
          fall: 190 + Math.random() * 220,
          spin: (Math.random() - 0.5) * 900,
          width: 5 + Math.random() * 5,
          height: index % 3 === 0 ? 20 + Math.random() * 10 : 7 + Math.random() * 5,
          color: COLORS[index % COLORS.length],
          duration: 1.5 + Math.random() * 0.7,
        };
      }),
    [],
  );

  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      style={origin.palette}
    >
      <motion.div
        className="absolute h-[440px] w-[440px] rounded-full mix-blend-screen"
        style={{
          left: origin.x - 220,
          top: origin.y - 220,
          background:
            'radial-gradient(circle, #fff 0%, var(--accent) 26%, transparent 68%)',
        }}
        initial={{ scale: 0.2, opacity: 0 }}
        animate={{ scale: [0.2, 1.1, 1.7], opacity: [0, reduceMotion ? 0.3 : 0.85, 0] }}
        transition={{ duration: 1.25, delay: 0.36, times: [0, 0.3, 1], ease: 'easeOut' }}
        onAnimationComplete={reduceMotion ? onDone : undefined}
      />
      {reduceMotion
        ? null
        : pieces.map((piece, index) => (
            <motion.span
              key={index}
              className="absolute rounded-[2px]"
              style={{
                left: origin.x,
                top: origin.y,
                width: piece.width,
                height: piece.height,
                background: piece.color,
              }}
              initial={{ x: 0, y: 0, scale: 0, rotate: 0, opacity: 1 }}
              animate={{
                x: [0, piece.x, piece.x * 1.2],
                y: [0, piece.y, piece.y + piece.fall],
                scale: [0, 1, 0.9],
                rotate: [0, piece.spin * 0.5, piece.spin],
                opacity: [1, 1, 0],
              }}
              transition={{
                duration: piece.duration,
                delay: 0.4,
                times: [0, 0.32, 1],
                ease: ['easeOut', 'easeIn'],
              }}
              onAnimationComplete={index === 0 ? () => window.setTimeout(onDone, 800) : undefined}
            />
          ))}
    </div>,
    document.body,
  );
}
