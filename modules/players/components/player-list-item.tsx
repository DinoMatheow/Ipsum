import type { SportKey } from '@/modules/lineups/types/lineup'
import { Check, Plus } from 'lucide-react'
import type { Player } from '../types/player'
import { PlayerAvatar } from './player-avatar'

type PlayerListItemProps = {
  player: Player
  sport: SportKey
  assigned: boolean
  selected?: boolean
  mobile?: boolean
  onSelect: () => void
  onDetail: () => void
}

export function PlayerListItem({
  player,
  sport,
  assigned,
  selected,
  mobile,
  onSelect,
  onDetail,
}: PlayerListItemProps) {
  return (
    <button
      type="button"
      className={`flex w-full cursor-pointer items-center gap-[9px] rounded-[5px] text-left hover:bg-white/[.055] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#ffe0eb] ${mobile ? 'px-[5px] py-2.5' : 'px-1.5 py-2'} ${selected ? 'bg-white/[.055]' : ''}`}
      onClick={onSelect}
      onDoubleClick={onDetail}
    >
      <span className="relative size-[34px] shrink-0">
        <PlayerAvatar
          src={player.avatar}
          className="size-full rounded-full border border-[#66505b] object-cover"
          fallback={
            <span className="grid size-full place-items-center rounded-full border border-[#66505b] bg-primary/15 text-xs font-bold text-primary">
              {player.name.slice(0, 2).toUpperCase()}
            </span>
          }
        />
        {assigned && !mobile && (
          <i className="absolute -right-0.5 -bottom-0.5 grid size-3.5 place-items-center rounded-full border border-card bg-primary text-primary-foreground">
            <Check size={9} />
          </i>
        )}
      </span>
      <span className="flex min-w-0 flex-col gap-1">
        <strong className="truncate text-[10px] font-semibold">
          {player.name}
        </strong>
        <small className="text-[9px] text-[#c0bac2]">
          {player.preferred[sport] || 'Sin posición'} · #{player.number}
        </small>
      </span>
      {assigned ? (
        <span className="ml-auto text-[7px] tracking-[.3px] whitespace-nowrap text-primary">
          EN CANCHA
        </span>
      ) : (
        <span className={mobile ? '' : 'ml-auto text-primary'}>
          <Plus size={mobile ? 16 : 14} />
        </span>
      )}
    </button>
  )
}
