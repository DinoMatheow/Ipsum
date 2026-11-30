import type { Player } from '@/modules/players/types/player'
import { rotationOrder } from './config/volleyball'
import type {
  CardBounds,
  Lineup,
  PlayerPlacement,
  Point,
  SportConfig,
  SportKey,
} from './types/lineup'

export function canPlay(player: Player, sport: SportKey): boolean {
  return player.sports.includes(sport)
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

function clampPoint(
  point: Point,
  { halfWidth, halfHeight }: CardBounds,
): Point {
  return {
    x: Math.min(100 - halfWidth, Math.max(halfWidth, point.x)),
    y: Math.min(100 - halfHeight, Math.max(halfHeight, point.y)),
  }
}

function overlaps(
  point: Point,
  occupied: Point[],
  { halfWidth, halfHeight }: CardBounds,
) {
  return occupied.some(
    (other) =>
      Math.abs(other.x - point.x) < halfWidth * 2 - 0.000001 &&
      Math.abs(other.y - point.y) < halfHeight * 2 - 0.000001,
  )
}

export function freePlayerLocations(
  lineup: Lineup,
  points: Record<string, Point>,
  config: SportConfig,
  bounds: CardBounds,
): Record<string, Point> {
  const players = config.positions.flatMap((slot) => {
    const id = lineup[slot]
    if (!id) return []
    const saved = points[id]
    const point =
      saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)
        ? saved
        : config.points[slot]
    return [{ id, point: clampPoint(point, bounds) }]
  })

  // Reserve each valid saved position before finding space for displaced cards.
  const locations: Record<string, Point> = {}
  const deferred = players.filter(({ id, point }) => {
    if (overlaps(point, Object.values(locations), bounds)) return true
    locations[id] = point
    return false
  })

  const { halfWidth, halfHeight } = bounds
  for (const { id, point } of deferred) {
    const occupied = Object.values(locations)
    const xs = [point.x, halfWidth, 100 - halfWidth]
    const ys = [point.y, halfHeight, 100 - halfHeight]
    for (const other of occupied) {
      xs.push(other.x - 2 * halfWidth, other.x + 2 * halfWidth)
      ys.push(other.y - 2 * halfHeight, other.y + 2 * halfHeight)
    }
    const nearest = xs
      .flatMap((x) => ys.map((y) => clampPoint({ x, y }, bounds)))
      .filter((candidate) => !overlaps(candidate, occupied, bounds))
      .sort(
        (a, b) =>
          Math.hypot(
            (a.x - point.x) / halfWidth,
            (a.y - point.y) / halfHeight,
          ) -
          Math.hypot((b.x - point.x) / halfWidth, (b.y - point.y) / halfHeight),
      )[0]
    if (nearest) {
      locations[id] = nearest
      continue
    }

    // On a narrow court, pack the full lineup if the preferred centers fragment the available space.
    const columns = Math.floor(100 / (2 * halfWidth))
    return Object.fromEntries(
      players.map(({ id }, index) => [
        id,
        {
          x: halfWidth * (2 * (index % columns) + 1),
          y: halfHeight * (2 * Math.floor(index / columns) + 1),
        },
      ]),
    )
  }
  return locations
}

export function placePlayer(
  lineup: Lineup,
  points: Record<string, Point>,
  config: SportConfig,
  placement: PlayerPlacement,
  bounds: CardBounds,
) {
  const { playerId, x, y } = placement
  if (!Number.isFinite(x) || !Number.isFinite(y)) return
  const slot =
    playerSlot(lineup, playerId) ?? config.positions.find((id) => !lineup[id])
  if (!slot) return

  const locations = freePlayerLocations(lineup, points, config, bounds)
  delete locations[playerId]
  const point = clampPoint({ x, y }, bounds)
  if (overlaps(point, Object.values(locations), bounds)) return

  return {
    lineup: assignPlayer(lineup, slot, playerId),
    points: { ...points, ...locations, [playerId]: point },
  }
}
