export function ErrorState({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-card px-3 py-2.5 text-xs">
      <p role="alert">{message}</p>
      <button
        type="button"
        className="cursor-pointer rounded border border-border px-2 py-1 font-semibold text-primary hover:border-primary focus-visible:outline-primary"
        onClick={onRetry}
      >
        Reintentar
      </button>
    </div>
  )
}
