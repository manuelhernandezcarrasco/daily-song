import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';

/** Hue/saturation picked from a cover; every card colour is derived from these two. */
interface CoverTone {
  hue: number;
  saturation: number;
}

const SPOTIFY_HUE = 141;
const NEUTRAL_THRESHOLD = 0.12;
const SAMPLE_SIZE = 40;
const HUE_BUCKETS = 24;

const toneCache = new Map<string, Promise<CoverTone | null>>();

/** Swaps the known CDN size tokens so thumbnails do not download 600px covers. */
export function getCoverThumbnail(coverUrl: string): string {
  return coverUrl
    .replace(/\/\d+x\d+bb\./, '/120x120bb.')
    .replace('/image/ab67616d0000b273', '/image/ab67616d00004851');
}

function readTone(image: HTMLImageElement): CoverTone | null {
  const canvas = document.createElement('canvas');
  canvas.width = SAMPLE_SIZE;
  canvas.height = SAMPLE_SIZE;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) {
    return null;
  }

  context.drawImage(image, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
  const { data } = context.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
  const buckets = Array.from({ length: HUE_BUCKETS }, () => ({
    weight: 0,
    x: 0,
    y: 0,
    saturation: 0,
  }));
  let totalChroma = 0;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] / 255;
    const g = data[i + 1] / 255;
    const b = data[i + 2] / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const chroma = max - min;
    totalChroma += chroma;
    if (chroma < 0.06) {
      continue;
    }

    let hue: number;
    if (max === r) {
      hue = ((g - b) / chroma + 6) % 6;
    } else if (max === g) {
      hue = (b - r) / chroma + 2;
    } else {
      hue = (r - g) / chroma + 4;
    }
    hue *= 60;

    const lightness = (max + min) / 2;
    const saturation = chroma / (1 - Math.abs(2 * lightness - 1) || 1);
    const bucket = buckets[Math.floor((hue / 360) * HUE_BUCKETS) % HUE_BUCKETS];
    const radians = (hue * Math.PI) / 180;
    bucket.weight += chroma;
    bucket.x += Math.cos(radians) * chroma;
    bucket.y += Math.sin(radians) * chroma;
    bucket.saturation += saturation * chroma;
  }

  const averageChroma = totalChroma / (SAMPLE_SIZE * SAMPLE_SIZE);
  const dominant = buckets.reduce((best, item) => (item.weight > best.weight ? item : best));
  if (dominant.weight === 0 || averageChroma < 0.025) {
    return { hue: 0, saturation: 0 };
  }

  return {
    hue: ((Math.atan2(dominant.y, dominant.x) * 180) / Math.PI + 360) % 360,
    saturation: Math.min(1, dominant.saturation / dominant.weight),
  };
}

function loadTone(coverUrl: string): Promise<CoverTone | null> {
  const cached = toneCache.get(coverUrl);
  if (cached) {
    return cached;
  }

  const pending = new Promise<CoverTone | null>((resolve) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      try {
        resolve(readTone(image));
      } catch {
        // Tainted canvas: the CDN did not allow reading pixels
        resolve(null);
      }
    };
    image.onerror = () => resolve(null);
    image.src = getCoverThumbnail(coverUrl);
  });
  toneCache.set(coverUrl, pending);
  return pending;
}

export type PaletteStyle = CSSProperties & Record<`--${string}`, string>;

function toStyle(tone: CoverTone | null): PaletteStyle {
  const isNeutral = tone !== null && tone.saturation < NEUTRAL_THRESHOLD;

  // Black and white covers get graphite paper with a Spotify green ribbon
  if (isNeutral) {
    return {
      '--accent': `hsl(${SPOTIFY_HUE} 70% 62%)`,
      '--paper': 'hsl(220 5% 27%)',
      '--paper-back': 'hsl(220 6% 66%)',
      '--tone': 'hsl(220 5% 25%)',
      '--deep': 'hsl(220 6% 11%)',
      '--ribbon': `hsl(${SPOTIFY_HUE} 73% 48%)`,
      '--ribbon-light': `hsl(${SPOTIFY_HUE} 76% 66%)`,
      '--ribbon-dark': `hsl(${SPOTIFY_HUE} 78% 27%)`,
    };
  }

  const hue = Math.round(tone?.hue ?? SPOTIFY_HUE);
  const saturation = Math.round(Math.min(0.72, Math.max(0.38, tone?.saturation ?? 0.6)) * 100);

  return {
    '--accent': `hsl(${hue} ${saturation}% 68%)`,
    '--paper': `hsl(${hue} ${saturation}% 36%)`,
    '--paper-back': `hsl(${hue} ${Math.round(saturation * 0.7)}% 74%)`,
    '--tone': `hsl(${hue} ${Math.round(saturation * 0.8)}% 28%)`,
    '--deep': `hsl(${hue} ${Math.round(saturation * 0.6)}% 11%)`,
    '--ribbon': `hsl(${hue} 42% 86%)`,
    '--ribbon-light': `hsl(${hue} 60% 96%)`,
    '--ribbon-dark': `hsl(${hue} 26% 58%)`,
  };
}

const DEFAULT_STYLE = toStyle(null);

export const TOMORROW_STYLE: PaletteStyle = {
  '--accent': `hsl(${SPOTIFY_HUE} 70% 62%)`,
  '--paper': 'hsl(150 6% 13%)',
  '--paper-back': 'hsl(150 5% 30%)',
  '--tone': 'hsl(150 7% 17%)',
  '--deep': 'hsl(150 8% 7%)',
  '--ribbon': 'hsl(150 5% 22%)',
  '--ribbon-light': 'hsl(150 6% 30%)',
  '--ribbon-dark': 'hsl(150 8% 12%)',
};

/** CSS variables for a cover. Only samples the image once `enabled` is true. */
export function useCoverPalette(coverUrl: string | undefined, enabled = true): PaletteStyle {
  const [style, setStyle] = useState<PaletteStyle>(DEFAULT_STYLE);

  useEffect(() => {
    if (!coverUrl || !enabled) {
      return;
    }
    let cancelled = false;
    void loadTone(coverUrl).then((tone) => {
      if (!cancelled) {
        setStyle(toStyle(tone));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [coverUrl, enabled]);

  return style;
}
