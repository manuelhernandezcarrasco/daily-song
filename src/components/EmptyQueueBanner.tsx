interface EmptyQueueBannerProps {
  visible: boolean;
}

export function EmptyQueueBanner({ visible }: EmptyQueueBannerProps) {
  if (!visible) {
    return null;
  }

  return (
    <div className="relative z-20 flex h-10 items-start justify-center px-4">
      <p
        role="status"
        className="flex items-center gap-2 rounded-full bg-black/30 px-3.5 py-1.5 text-xs font-medium text-white/80"
      >
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" />
        No hay próximas canciones. El histórico sigue aquí.
      </p>
    </div>
  );
}
