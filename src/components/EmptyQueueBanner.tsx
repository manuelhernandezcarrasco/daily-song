import { Info } from 'lucide-react';

interface EmptyQueueBannerProps {
  visible: boolean;
}

export function EmptyQueueBanner({ visible }: EmptyQueueBannerProps) {
  if (!visible) {
    return null;
  }

  return (
    <div className="mx-auto mt-3 w-full max-w-xl px-4">
      <div
        role="status"
        className="flex items-center gap-2.5 rounded-xl border border-amber-400/20 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200/90 sm:text-sm"
      >
        <Info className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
        <p>
          La lista de próximas canciones está vacía por ahora. Mientras tanto,
          puedes volver a escuchar todo el histórico.
        </p>
      </div>
    </div>
  );
}
