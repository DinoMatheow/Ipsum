export function boardPerf(
  event: string,
  fields: Record<string, string | number | boolean | null> = {},
) {
  if (process.env.NODE_ENV === 'development') {
    console.debug(
      '[teamboard:perf]',
      event,
      JSON.stringify({
        atMs: Math.round(performance.now()),
        epochMs: Date.now(),
        ...fields,
      }),
    )
  }
}

export function boardTimer(event: string) {
  if (process.env.NODE_ENV !== 'development') return () => {}
  const start = performance.now()
  return (fields?: Record<string, string | number | boolean | null>) =>
    boardPerf(event, {
      ...fields,
      durationMs: Math.round(performance.now() - start),
    })
}
