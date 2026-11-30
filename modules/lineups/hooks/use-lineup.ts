import { usePlayers } from '@/modules/players/hooks/use-player'
import { defaultFormation, formations } from '../config/football'
import { initialLineups, sportConfigs } from '../config/sports'
import {
  assignPlayer,
  benchPlayer,
  canPlay,
  emptyLineup,
  placePlayer,
  rotateVolleyball,
} from '../operations'
import type {
  CardBounds,
  Lineup,
  LineupDraft,
  LineupMode,
  Point,
  SportKey,
} from '../types/lineup'
import { serializeDraft } from '../draft'
import { useLineups } from './use-lineups'
import { useUpdateLineup } from './use-update-lineup'

export function useLineup(sport: SportKey, live: boolean) {
  const players = usePlayers()
  const remote = useLineups(live)
  const update = useUpdateLineup(sport)
  const roster = players.data ?? []
  const config = sportConfigs[sport]
  const accessDenied = [401, 403].includes(remote.error?.status ?? 0)
  const rows = accessDenied ? undefined : remote.data?.lineups
  const saved = rows?.[sport]
  const optimistic =
    update.pending?.base.version === saved?.version
      ? update.pending?.draft
      : undefined
  const draft = optimistic ?? saved
  const canEdit = Boolean(
    saved && remote.data?.canWrite && players.data && !update.pending,
  )

  function visibleLineup(key: SportKey, stored: Lineup): Lineup {
    const eligibleIds = new Set(
      roster.filter((player) => canPlay(player, key)).map(({ id }) => id),
    )
    return Object.fromEntries(
      sportConfigs[key].positions.map((slot) => {
        const id = stored[slot]
        return [slot, id && eligibleIds.has(id) ? id : null]
      }),
    )
  }

  const lineups = {
    football: visibleLineup(
      'football',
      (sport === 'football' ? draft?.lineup : rows?.football.lineup) ??
        initialLineups.football,
    ),
    basketball: visibleLineup(
      'basketball',
      (sport === 'basketball' ? draft?.lineup : rows?.basketball.lineup) ??
        initialLineups.basketball,
    ),
    volleyball: visibleLineup(
      'volleyball',
      (sport === 'volleyball' ? draft?.lineup : rows?.volleyball.lineup) ??
        initialLineups.volleyball,
    ),
  }
  const lineup = lineups[sport]
  const mode = draft?.mode ?? 'tactical'
  const formation =
    (sport === 'football' ? draft?.formation : rows?.football.formation) ??
    defaultFormation
  const points = draft?.points ?? {}
  const usedIds = new Set(
    Object.values(lineup).filter((id): id is string => Boolean(id)),
  )
  const eligible = roster.filter((player) => canPlay(player, sport))
  const bench = eligible.filter((player) => !usedIds.has(player.id))

  function save(patch: Partial<LineupDraft>) {
    if (!canEdit || !saved) return false
    const next = { mode, formation: saved.formation, lineup, points, ...patch }
    const activeIds = new Set(Object.values(next.lineup))
    next.points = Object.fromEntries(
      Object.entries(next.points).filter(([id]) => activeIds.has(id)),
    )
    if (
      JSON.stringify(serializeDraft(saved)) ===
      JSON.stringify(serializeDraft(next))
    )
      return false
    return update.submit(saved, next)
  }

  return {
    players,
    remote,
    canEdit,
    saving: Boolean(update.pending),
    optimistic: Boolean(optimistic),
    saveError: update.error,
    version: saved?.version,
    config,
    lineup,
    lineups,
    mode,
    formation,
    roster,
    usedIds,
    eligible,
    bench,
    points,

    assign(slot: string, id: string) {
      return (
        config.positions.includes(slot) &&
        eligible.some((player) => player.id === id) &&
        save({ lineup: assignPlayer(lineup, slot, id) })
      )
    },

    assignFirstOpen(id: string) {
      const slot = config.positions.find((position) => !lineup[position])
      if (
        slot &&
        !usedIds.has(id) &&
        eligible.some((player) => player.id === id)
      ) {
        return save({ lineup: assignPlayer(lineup, slot, id) })
      }
      return false
    },

    place(id: string, point: Point, bounds: CardBounds) {
      if (mode !== 'free' || !eligible.some((player) => player.id === id))
        return false
      const placement = placePlayer(
        lineup,
        points,
        config,
        { playerId: id, ...point },
        bounds,
      )
      return Boolean(placement && save(placement))
    },

    putOnBench: (id: string) =>
      usedIds.has(id) && save({ lineup: benchPlayer(lineup, id) }),
    clear: () => save({ lineup: emptyLineup(config.positions) }),
    rotate: () =>
      sport === 'volleyball' && save({ lineup: rotateVolleyball(lineup) }),
    setMode: (next: LineupMode) => save({ mode: next }),
    setFormation: (next: string) =>
      sport === 'football' &&
      Object.hasOwn(formations, next) &&
      save({ formation: next }),
  }
}
