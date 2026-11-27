import type { Player } from '@/modules/players/types/player'
import { formations } from '../config/football'
import { sportConfigs, sports } from '../config/sports'
import {
  assignPlayer,
  benchPlayer,
  canPlay,
  emptyLineup,
  placePlayer,
  rotateVolleyball,
} from '../operations'
import type { Lineup, LineupMode, Point, SportKey } from '../types/lineup'
import { useLocalTeam } from './use-local-team'

export function useLineup(sport: SportKey) {
  const [team, setTeam] = useLocalTeam()
  const config = sportConfigs[sport]
  const { roster, lineups, modes, freePoints } = team
  const lineup = lineups[sport]
  const mode = modes[sport]
  const formation = team.formations.football
  const usedIds = new Set(
    Object.values(lineup).filter((id): id is string => Boolean(id)),
  )
  const eligible = roster.filter((player) => canPlay(player, sport))
  const bench = eligible.filter((player) => !usedIds.has(player.id))

  function updateLineup(update: (lineup: Lineup) => Lineup) {
    setTeam((current) => ({
      ...current,
      lineups: { ...current.lineups, [sport]: update(current.lineups[sport]) },
    }))
  }

  function assign(slot: string, id: string) {
    if (
      !config.positions.includes(slot) ||
      !eligible.some((player) => player.id === id)
    )
      return false
    updateLineup((current) => assignPlayer(current, slot, id))
    return true
  }

  function assignFirstOpen(id: string) {
    if (!eligible.some((player) => player.id === id)) return
    updateLineup((current) => {
      const slot = config.positions.find((position) => !current[position])
      return slot ? assignPlayer(current, slot, id) : current
    })
  }

  function place(
    id: string,
    point: Point,
    halfWidth: number,
    halfHeight: number,
  ) {
    if (!eligible.some((player) => player.id === id)) return false
    const calculate = (current: Lineup, points: Record<string, Point>) =>
      placePlayer(
        current,
        points,
        config.points,
        config.positions,
        { playerId: id, ...point },
        halfWidth,
        halfHeight,
      )
    const placement = calculate(lineup, freePoints[sport])
    if (!placement) return false
    setTeam((current) => {
      const next = calculate(current.lineups[sport], current.freePoints[sport])
      if (!next) return current
      return {
        ...current,
        lineups: { ...current.lineups, [sport]: next.lineup },
        freePoints: { ...current.freePoints, [sport]: next.points },
      }
    })
    return placement.clearSelection
  }

  function savePlayer(player: Player) {
    setTeam((current) => {
      const next = { ...current.lineups }
      for (const { key } of sports) {
        if (!canPlay(player, key)) next[key] = benchPlayer(next[key], player.id)
      }
      return {
        ...current,
        roster: current.roster.map((entry) =>
          entry.id === player.id ? player : entry,
        ),
        lineups: next,
      }
    })
  }

  return {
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
      updateLineup((current) => benchPlayer(current, id)),
    clear: () => updateLineup(() => emptyLineup(config.positions)),
    rotate: () => {
      if (sport === 'volleyball') updateLineup(rotateVolleyball)
    },
    setMode: (next: LineupMode) =>
      setTeam((current) => ({
        ...current,
        modes: { ...current.modes, [sport]: next },
      })),
    setFormation: (next: string) => {
      if (Object.hasOwn(formations, next))
        setTeam((current) => ({ ...current, formations: { football: next } }))
    },
  }
}
