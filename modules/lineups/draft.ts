import type { LineupDraft } from './types/lineup'

export function serializeDraft({ lineup, points }: LineupDraft) {
  return Object.entries(lineup).flatMap(([slotId, playerId]) =>
    playerId ? [{ slotId, playerId, ...points[playerId] }] : [],
  )
}
