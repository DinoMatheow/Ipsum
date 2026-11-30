import 'server-only'

import { sportConfigs } from '../config/sports'
import { formations } from '../config/football'
import { emptyLineup } from '../operations'
import { isPlayerUuid } from '@/modules/players/server/avatar-storage'
import type { LineupDraft, SavedLineup, SportKey } from '../types/lineup'

export const lineupColumns =
  'sport,mode,formation,placements,version,updated_at'

export function isSport(value: unknown): value is SportKey {
  return typeof value === 'string' && Object.hasOwn(sportConfigs, value)
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCoordinate(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 100
  )
}

export function parseDraft(
  sport: SportKey,
  input: unknown,
): LineupDraft | null {
  if (!isObject(input)) return null
  const { mode, formation, placements } = input
  const { max, positions } = sportConfigs[sport]
  if (
    (mode !== 'free' && mode !== 'tactical') ||
    (sport === 'football'
      ? typeof formation !== 'string' || !Object.hasOwn(formations, formation)
      : formation !== null) ||
    !Array.isArray(placements) ||
    placements.length > max
  )
    return null

  const lineup = emptyLineup(positions)
  const points: LineupDraft['points'] = {}
  const seen = new Set<string>()

  for (const entry of placements) {
    if (!isObject(entry)) return null
    const { playerId, slotId, x, y } = entry
    if (
      typeof playerId !== 'string' ||
      !isPlayerUuid(playerId) ||
      typeof slotId !== 'string' ||
      !positions.includes(slotId) ||
      lineup[slotId] ||
      seen.has(playerId.toLowerCase()) ||
      ((x !== undefined || y !== undefined) &&
        (!isCoordinate(x) || !isCoordinate(y)))
    )
      return null

    const id = playerId.toLowerCase()
    seen.add(id)
    lineup[slotId] = id
    if (isCoordinate(x) && isCoordinate(y)) points[id] = { x, y }
  }

  return { mode, formation: formation as string | null, lineup, points }
}

export function parseSaved(input: unknown): SavedLineup {
  if (
    !isObject(input) ||
    !isSport(input.sport) ||
    !isVersion(input.version) ||
    typeof input.updated_at !== 'string' ||
    !Number.isFinite(Date.parse(input.updated_at))
  ) {
    throw new Error('Metadatos de alineación inválidos')
  }
  const draft = parseDraft(input.sport, input)
  if (!draft) throw new Error('Alineación persistida incompatible')
  return {
    ...draft,
    sport: input.sport,
    version: input.version,
    updatedAt: input.updated_at,
  }
}

export function isVersion(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 2147483647
  )
}
