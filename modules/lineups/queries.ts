import type { LineupSnapshot, SavedLineup } from './types/lineup'

export const lineupsQueryKey = ['lineups'] as const
export const updateLineupKey = ['lineups', 'update'] as const

export class LineupRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly current?: SavedLineup,
  ) {
    super(message)
  }
}

export function keepLatest(current: SavedLineup, incoming: SavedLineup) {
  return current.version >= incoming.version ? current : incoming
}

export function reconcileSnapshot(
  previous: LineupSnapshot | undefined,
  incoming: LineupSnapshot,
): LineupSnapshot {
  if (!previous) return incoming
  const { football, basketball, volleyball } = previous.lineups
  return {
    ...incoming,
    lineups: {
      football: keepLatest(football, incoming.lineups.football),
      basketball: keepLatest(basketball, incoming.lineups.basketball),
      volleyball: keepLatest(volleyball, incoming.lineups.volleyball),
    },
  }
}
