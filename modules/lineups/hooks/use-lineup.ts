import { usePlayers } from '@/modules/players/hooks/use-player'
import { sportConfigs } from '../config/sports'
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
  LineupDraft,
  LineupIdentity,
  Point,
} from '../types/lineup'
import { serializeDraft } from '../draft'
import { useLineupQuery } from './use-lineups'
import { useUpdateLineup } from './use-update-lineup'

export function useLineup(
  identity: LineupIdentity,
  live: boolean,
  ready: boolean,
) {
  const { sport, mode, formation } = identity
  const players = usePlayers()
  const remote = useLineupQuery(identity, live, ready)
  const update = useUpdateLineup(identity)
  const roster = players.data ?? []
  const config = sportConfigs[sport]
  const accessDenied = [401, 403].includes(remote.error?.status ?? 0)
  const saved = accessDenied ? undefined : remote.data?.lineup
  const optimistic =
    update.pending?.base.version === saved?.version
      ? update.pending?.draft
      : undefined
  const draft = optimistic ?? saved
  const canEdit = Boolean(
    saved && remote.data?.canWrite && players.data && !update.pending,
  )

  const eligible = roster.filter((player) => canPlay(player, sport))
  const eligibleIds = new Set(eligible.map(({ id }) => id))
  const lineup = emptyLineup(config.positions)
  for (const slot of config.positions) {
    const id = draft?.lineup[slot]
    if (id && eligibleIds.has(id)) lineup[slot] = id
  }
  const points = draft?.points ?? {}
  const usedIds = new Set(
    Object.values(lineup).filter((id): id is string => Boolean(id)),
  )
  const bench = eligible.filter((player) => !usedIds.has(player.id))

  function save(patch: Partial<LineupDraft>) {
    if (!canEdit || !saved) return false
    const next = { lineup, points, ...patch }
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
  }
}
