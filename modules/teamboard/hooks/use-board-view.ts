import { useEffect, useState } from 'react'
import { sportConfigs } from '@/modules/lineups/config/sports'
import {
  isLineupMode,
  isSport,
  parseIdentity,
} from '@/modules/lineups/identity'
import type { LineupMode, SportKey } from '@/modules/lineups/types/lineup'

type SportView = { mode: LineupMode; formation: string | null }
type BoardView = {
  sport: SportKey
  views: Partial<Record<SportKey, SportView>>
}
const storageKey = 'ipsum:board-view'
const initialView: BoardView = { sport: 'football', views: {} }

function readView(): BoardView {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    const views: BoardView['views'] = {}
    for (const sport of Object.keys(sportConfigs).filter(isSport)) {
      const view = saved?.views?.[sport]
      const tactical = parseIdentity(sport, 'tactical', view?.formation)
      if (isLineupMode(view?.mode) && tactical)
        views[sport] = { mode: view.mode, formation: tactical.formation }
    }
    return {
      sport: isSport(saved?.sport) ? saved.sport : initialView.sport,
      views,
    }
  } catch {
    return initialView
  }
}

export function identityForSport(view: BoardView, sport: SportKey) {
  const mode = view.views[sport]?.mode ?? 'tactical'
  const formation =
    mode === 'tactical'
      ? (view.views[sport]?.formation ??
        sportConfigs[sport].formations?.default ??
        null)
      : null
  return { sport, mode, formation }
}

export function useBoardView() {
  const [stored, setStored] = useState<BoardView | null>(null)
  useEffect(() => setStored(readView()), [])
  useEffect(() => {
    if (!stored) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(stored))
    } catch {
      // Navigation still works when the browser blocks storage.
    }
  }, [stored])
  const view = stored ?? initialView
  const sport = view.sport

  function setSportView(patch: Partial<SportView>) {
    setStored((previous) => {
      const current = previous ?? initialView
      const options = current.views[sport] ?? {
        mode: 'tactical',
        formation: sportConfigs[sport].formations?.default ?? null,
      }
      return {
        ...current,
        views: { ...current.views, [sport]: { ...options, ...patch } },
      }
    })
  }

  return {
    view,
    ready: stored !== null,
    identity: identityForSport(view, sport),
    setSport: (next: SportKey) =>
      setStored((previous) => ({ ...(previous ?? initialView), sport: next })),
    setMode: (mode: LineupMode) => setSportView({ mode }),
    setFormation: (formation: string) => {
      if (parseIdentity(sport, 'tactical', formation))
        setSportView({ formation })
    },
  }
}
