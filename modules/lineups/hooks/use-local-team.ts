import { players } from '@/lib/team-data'
import type { Player } from '@/modules/players/types/player'
import { useEffect, useState } from 'react'
import { defaultFormation, formations } from '../config/football'
import { initialLineups, sports } from '../config/sports'
import { canPlay } from '../operations'
import type { FreePoints, Lineup, Lineups, Modes } from '../types/lineup'

type LocalTeam = {
  roster: Player[]
  lineups: Lineups
  formations: { football: string }
  modes: Modes
  freePoints: FreePoints
}

const storageKey = 'teamboard-lineups-v2'
const defaults: LocalTeam = {
  roster: players,
  lineups: initialLineups,
  formations: { football: defaultFormation },
  modes: {
    football: 'tactical',
    basketball: 'tactical',
    volleyball: 'tactical',
  },
  freePoints: { football: {}, basketball: {}, volleyball: {} },
}

function readTeam(): LocalTeam {
  const raw =
    localStorage.getItem(storageKey) ||
    localStorage.getItem('teamboard-lineups-v1')
  if (!raw) return defaults
  const saved: Partial<LocalTeam & Lineups> | null = JSON.parse(raw)
  if (!saved) return defaults

  const roster = Array.isArray(saved.roster) ? saved.roster : players
  const savedLineups = saved.lineups ?? saved
  const formation = saved.formations?.football ?? defaultFormation
  const lineups = { ...initialLineups }
  const modes = { ...defaults.modes }
  const freePoints = { ...defaults.freePoints }

  for (const { key, positions, max } of sports) {
    const source = savedLineups[key]
    if (source) {
      const seen = new Set<string>()
      const cleaned: Lineup = {}
      for (const slot of positions) {
        const player = roster.find(({ id }) => id === source[slot])
        if (
          player &&
          canPlay(player, key) &&
          !seen.has(player.id) &&
          seen.size < max
        ) {
          seen.add(player.id)
          cleaned[slot] = player.id
        } else cleaned[slot] = null
      }
      lineups[key] = cleaned
    }
    if (saved.modes?.[key] === 'free') modes[key] = 'free'
    freePoints[key] = saved.freePoints?.[key] ?? {}
  }

  return {
    roster,
    lineups,
    formations: {
      football: Object.hasOwn(formations, formation)
        ? formation
        : defaultFormation,
    },
    modes,
    freePoints,
  }
}

export function useLocalTeam() {
  const [team, setTeam] = useState(defaults)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      setTeam(readTeam())
    } catch {
      setTeam(defaults)
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(team))
    } catch {
      // The current session remains usable when storage is unavailable.
    }
  }, [team, hydrated])

  return [team, setTeam] as const
}
