import type { Player } from '@/modules/players/types/player'
import { useCallback, useState } from 'react'
import { playerSlot } from '../operations'
import type { Lineup, LineupMode } from '../types/lineup'

export function useLineupSelection(
  lineup: Lineup,
  mode: LineupMode,
  assign: (slot: string, id: string) => boolean,
) {
  const [player, setPlayer] = useState<Player | null>(null)
  const [slot, setSlot] = useState<string | null>(null)

  const clear = useCallback(() => {
    setPlayer(null)
    setSlot(null)
  }, [])

  function apply(position: string, id: string) {
    if (assign(position, id)) clear()
  }

  function selectRosterPlayer(next: Player) {
    if (player?.id === next.id) return setPlayer(null)
    if (mode === 'free') return setPlayer(next)
    if (slot) return apply(slot, next.id)
    const source = player && playerSlot(lineup, player.id)
    const target = playerSlot(lineup, next.id)
    if (player && source && target) return apply(target, player.id)
    if (source) return apply(source, next.id)
    setPlayer(next)
  }

  function selectFieldPlayer(next: Player, position: string) {
    if (player?.id === next.id) return setPlayer(null)
    if (mode === 'tactical' && player) return apply(position, player.id)
    setPlayer(next)
  }

  function selectSlot(position: string) {
    if (player) return apply(position, player.id)
    setSlot(slot ? null : position)
  }

  return {
    player,
    slot,
    clear,
    apply,
    selectRosterPlayer,
    selectFieldPlayer,
    selectSlot,
  }
}
