import { lineupIdentityParts } from './identity'
import type {
  LineupIdentity,
  LineupSnapshot,
  SavedLineup,
} from './types/lineup'

export const lineupsQueryKey = ['lineups'] as const
export const lineupQueryKey = (identity: LineupIdentity) =>
  [...lineupsQueryKey, ...lineupIdentityParts(identity)] as const
export const updateLineupKey = (identity: LineupIdentity) =>
  ['update-lineup', ...lineupIdentityParts(identity)] as const

export class LineupRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly current?: SavedLineup,
  ) {
    super(message)
  }
}

export function reconcileSnapshot(
  previous: LineupSnapshot | undefined,
  incoming: LineupSnapshot,
): LineupSnapshot {
  if (!previous || previous.lineup.version < incoming.lineup.version)
    return incoming
  return previous.canWrite === incoming.canWrite
    ? previous
    : { ...incoming, lineup: previous.lineup }
}
