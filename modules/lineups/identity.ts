import { sportConfigs } from './config/sports'
import type { LineupIdentity, LineupMode, SportKey } from './types/lineup'

export function isSport(value: unknown): value is SportKey {
  return typeof value === 'string' && Object.hasOwn(sportConfigs, value)
}

export function isLineupMode(value: unknown): value is LineupMode {
  return value === 'free' || value === 'tactical'
}

export function parseIdentity(
  sport: unknown,
  mode: unknown,
  formation: unknown,
): LineupIdentity | null {
  if (!isSport(sport) || !isLineupMode(mode)) return null
  const formations = sportConfigs[sport].formations
  if (mode === 'free' || !formations)
    return formation === null ? { sport, mode, formation } : null
  return typeof formation === 'string' &&
    Object.hasOwn(formations.slots, formation)
    ? { sport, mode, formation }
    : null
}

export function lineupIdentityParts({
  sport,
  mode,
  formation,
}: LineupIdentity) {
  return [sport, mode, formation] as const
}

export function lineupUrl(identity: LineupIdentity, write = false) {
  const { sport, mode, formation } = identity
  const params = new URLSearchParams({ mode })
  if (formation !== null) params.set('formation', formation)
  if (!write) params.set('sport', sport)
  return `/api/lineups${write ? `/${sport}` : ''}?${params}`
}

export function isVersion(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 2147483647
  )
}
