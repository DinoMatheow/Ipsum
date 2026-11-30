import type { SupabaseClient } from '@supabase/supabase-js'
import 'server-only'

import { sportConfigs } from '../config/sports'
import { isVersion, parseIdentity } from '../identity'
import { emptyLineup } from '../operations'
import { isPlayerUuid } from '@/modules/players/server/avatar-storage'
import type {
  LineupDraft,
  LineupIdentity,
  SavedLineup,
  SportKey,
} from '../types/lineup'

export const lineupColumns =
  'sport,mode,formation,placements,version,updated_at'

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
  placements: unknown,
): LineupDraft | null {
  const { max, positions } = sportConfigs[sport]
  if (!Array.isArray(placements) || placements.length > max) return null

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

  return { lineup, points }
}

export function parseSaved(input: unknown): SavedLineup {
  if (
    !isObject(input) ||
    !isVersion(input.version) ||
    typeof input.updated_at !== 'string' ||
    !Number.isFinite(Date.parse(input.updated_at))
  ) {
    throw new Error('Metadatos de alineación inválidos')
  }
  const identity = parseIdentity(input.sport, input.mode, input.formation)
  const draft = identity && parseDraft(identity.sport, input.placements)
  if (!identity || !draft) throw new Error('Alineación persistida incompatible')
  return {
    ...draft,
    ...identity,
    version: input.version,
    updatedAt: input.updated_at,
  }
}

export async function readLineup(
  admin: SupabaseClient,
  identity: LineupIdentity,
) {
  const query = admin
    .from('lineups')
    .select(lineupColumns)
    .eq('sport', identity.sport)
    .eq('mode', identity.mode)
  const { data, error } = await (
    identity.formation === null
      ? query.is('formation', null)
      : query.eq('formation', identity.formation)
  ).maybeSingle()
  if (error) throw error
  return data ? parseSaved(data) : null
}
