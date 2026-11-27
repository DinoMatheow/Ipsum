import type { Player } from '@/modules/players/types/player'
import { rotationOrder } from './config/volleyball'
import type { Lineup, PlayerPlacement, Point, SportKey } from './types/lineup'

export function canPlay(player: Player, sport: SportKey) {
  return (
    player.sports?.includes(sport) &&
    (sport !== 'football' || player.gender === 'male')
  )
}

export function playerSlot(lineup: Lineup, playerId: string) {
  return Object.keys(lineup).find((slot) => lineup[slot] === playerId)
}

export function assignPlayer(lineup: Lineup, slot: string, playerId: string) {
  const next = { ...lineup, [slot]: playerId }
  const previous = playerSlot(lineup, playerId)
  if (previous && previous !== slot) next[previous] = lineup[slot] ?? null
  return next
}

export function benchPlayer(lineup: Lineup, playerId: string) {
  return Object.fromEntries(
    Object.entries(lineup).map(([slot, id]) => [
      slot,
      id === playerId ? null : id,
    ]),
  )
}

export function emptyLineup(positions: string[]): Lineup {
  return Object.fromEntries(positions.map((slot) => [slot, null]))
}

export function rotateVolleyball(lineup: Lineup): Lineup {
  const next = { ...lineup }
  for (const [index, slot] of rotationOrder.entries()) {
    const previous = rotationOrder.at(index - 1)!
    next[slot] = lineup[previous] ?? null
  }
  return next
}

export function placePlayer(
  lineup: Lineup,
  points: Record<string, Point>,
  fallback: Record<string, Point>,
  positions: string[],
  placement: PlayerPlacement,
  halfWidth: number,
  halfHeight: number,
) {
  const { playerId, x, y } = placement
  const previous = playerSlot(lineup, playerId)
  const occupant = positions.find((slot) => {
    const id = lineup[slot]
    if (!id || id === playerId) return false
    const other = points[id] ?? fallback[slot]
    return (
      Math.abs(other.x - x) <= halfWidth + 7 &&
      Math.abs(other.y - y) <= halfHeight + 9
    )
  })
  const slot = occupant ?? previous ?? positions.find((key) => !lineup[key])
  if (!slot) return undefined

  const nextPoints = { ...points, [playerId]: { x, y } }
  const displaced = lineup[slot]
  if (occupant && previous && displaced) {
    nextPoints[displaced] = points[playerId] ?? fallback[previous]
  }
  return {
    lineup: assignPlayer(lineup, slot, playerId),
    points: nextPoints,
    clearSelection: !occupant && !previous,
  }
}
