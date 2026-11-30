import type { LineupDraft } from './types/lineup'

export function serializeDraft({
  mode,
  formation,
  lineup,
  points,
}: LineupDraft) {
  return {
    mode,
    formation,
    placements: Object.entries(lineup).flatMap(([slotId, playerId]) =>
      playerId ? [{ slotId, playerId, ...points[playerId] }] : [],
    ),
  }
}
