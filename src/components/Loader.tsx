export function Loader({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 gap-3 text-white/60">
      <div className="h-8 w-8 rounded-full border-2 border-white/20 border-t-accent animate-spin" />
      {label && <div className="text-sm">{label}</div>}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="card border-err/30 bg-err/10 text-err text-sm">
      <div className="font-semibold mb-1">Error</div>
      <div className="text-white/80">{message}</div>
      {onRetry && (
        <button className="btn-ghost mt-3" onClick={onRetry}>
          Reintentar
        </button>
      )}
    </div>
  );
}
