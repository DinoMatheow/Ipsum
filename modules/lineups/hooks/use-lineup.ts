import type { Player } from '@/modules/players/types/player'
import { formations } from '../config/football'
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
  Lineup,
  LineupMode,
  Point,
  SportKey,
} from '../types/lineup'
import { useLocalTeam } from './use-local-team'
import { usePlayers } from '@/modules/players/hooks/use-player'

export function useLineup(sport: SportKey) {
  const [team, setTeam] = useLocalTeam()

  // Jugadores obtenidos desde la API
  const {
    data: roster = [],
    isPending,
    isError,
    error,
  } = usePlayers()

  // Configuración deportiva
  const config = sportConfigs[sport]
  const { lineups, modes, freePoints } = team

  const lineup = lineups[sport]
  const mode = modes[sport]
  const formation = team.formations.football

  // Jugadores titulares
  const usedIds = new Set(
    Object.values(lineup).filter(
      (id): id is string => Boolean(id),
    ),
  )

  // Jugadores elegibles
  const eligible = roster.filter((player) =>
    canPlay(player, sport),
  )

  // Jugadores disponibles
  const bench = eligible.filter(
    (player) => !usedIds.has(player.id),
  )

  function updateLineup(update: (lineup: Lineup) => Lineup) {
    setTeam((current) => ({
      ...current,
      lineups: {
        ...current.lineups,
        [sport]: update(current.lineups[sport]),
      },
    }))
  }

  function assign(slot: string, id: string) {
    if (
      !config.positions.includes(slot) ||
      !eligible.some((player) => player.id === id)
    ) {
      return false
    }

    updateLineup((current) =>
      assignPlayer(current, slot, id),
    )

    return true
  }

  function assignFirstOpen(id: string) {
    if (!eligible.some((player) => player.id === id)) {
      return
    }

    updateLineup((current) => {
      const slot = config.positions.find(
        (position) => !current[position],
      )

      return slot
        ? assignPlayer(current, slot, id)
        : current
    })
  }

  function place(
    id: string,
    point: Point,
    halfWidth: number,
    halfHeight: number,
  ) {
    if (!eligible.some((player) => player.id === id)) {
      return false
    }

    const calculate = (
      current: Lineup,
      points: Record<string, Point>,
    ) =>
      placePlayer(
        current,
        points,
        config.points,
        config.positions,
        { playerId: id, ...point },
        halfWidth,
        halfHeight,
      )

    const placement = calculate(
      lineup,
      freePoints[sport],
    )

    if (!placement) return false

    setTeam((current) => {
      const next = calculate(
        current.lineups[sport],
        current.freePoints[sport],
      )

      if (!next) return current

      return {
        ...current,
        lineups: {
          ...current.lineups,
          [sport]: next.lineup,
        },
        freePoints: {
          ...current.freePoints,
          [sport]: next.points,
        },
      }
    })

    return placement.clearSelection
  }

  // Temporal: pendiente de implementar useMutation
  function savePlayer(_player: Player) {
    console.warn('La edición de jugadores aún no está habilitada')
  }

  return {
    isPending,
    isError,
    error,
    config,
    lineup,
    lineups,
    mode,
    formation,
    roster,
    usedIds,
    eligible,
    bench,
    points: freePoints[sport],

    assign,
    assignFirstOpen,
    place,
    savePlayer,

    putOnBench: (id: string) =>
      updateLineup((current) =>
        benchPlayer(current, id),
      ),

    clear: () =>
      updateLineup(() =>
        emptyLineup(config.positions),
      ),

    rotate: () => {
      if (sport === 'volleyball') {
        updateLineup(rotateVolleyball)
      }
    },

    setMode: (next: LineupMode) =>
      setTeam((current) => ({
        ...current,
        modes: {
          ...current.modes,
          [sport]: next,
        },
      })),

    setFormation: (next: string) => {
      if (Object.hasOwn(formations, next)) {
        setTeam((current) => ({
          ...current,
          formations: { football: next },
        }))
      }
    },
  }
}