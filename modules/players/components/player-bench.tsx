import { Skeleton } from '@/components/ui/skeleton'
import { DropTarget } from '@/modules/lineups/components/drop-target'
import { positionNames } from '@/modules/lineups/config/sports'
import type { SportKey } from '@/modules/lineups/types/lineup'
import { DraggablePlayerCard } from '@/modules/players/components/draggable-player-card'
import type { Player } from '@/modules/players/types/player'
import { ChevronDown, Plus } from 'lucide-react'
export function PlayerBench({
  benchPlayers,
  loading,
  sport,
  onOpenRoster,
  onSelect,
  onDetail,
  lineupActionsDisabled,
  onAssign,
}: {
  benchPlayers: Player[]
  loading: boolean
  sport: SportKey
  onOpenRoster: () => void
  onSelect: (player: Player) => void
  onDetail: (player: Player) => void
  lineupActionsDisabled: boolean
  onAssign: (playerId: string) => void
}) {
  return (
    <section
      data-selection-area
      className="mt-[15px] border-t border-[#343039] pt-3"
    >
      <div className="mb-[9px] flex items-end justify-between [&_h3]:mt-[5px] [&_h3]:text-sm [&_h3]:font-bold [&_h3]:tracking-[-.3px] [&_h3_span]:ml-1 [&_h3_span]:font-mono [&_h3_span]:text-[10px] [&_h3_span]:font-normal [&_h3_span]:text-[#d4ced6]">
        <div>
          <span className="section-kicker">A LA ESPERA</span>
          <h3>
            Banquillo <span>{loading ? '—' : benchPlayers.length}</span>
          </h3>
        </div>
        <button
          className="flex cursor-pointer items-center gap-1 text-[9px] text-[#ded8e0]"
          onClick={onOpenRoster}
        >
          Ver plantel <ChevronDown size={13} />
        </button>
      </div>
      <DropTarget
        id="bench"
        className="flex min-h-[84px] [scrollbar-width:thin] [scrollbar-color:#66525d_transparent] gap-2 overflow-x-auto rounded-md px-px pt-0.5 pb-2 data-[over]:bg-primary/[.08] data-[over]:outline data-[over]:outline-primary data-[over]:outline-dashed max-[760px]:min-h-[76px]"
      >
        {loading &&
          Array.from({ length: 4 }, (_, index) => (
            <Skeleton
              key={index}
              aria-hidden="true"
              className="h-[76px] min-w-[135px] max-[760px]:h-[70px] max-[760px]:min-w-[124px]"
            />
          ))}
        {benchPlayers.slice(0, 8).map((player) => (
          <div
            className="group relative flex h-[76px] min-w-[135px] items-center gap-[7px] rounded-md border border-[#39343c] bg-[#222128] px-1.5 py-1 max-[760px]:h-[70px] max-[760px]:min-w-[124px] max-[380px]:min-w-[112px]"
            key={player.id}
          >
            <DraggablePlayerCard
              player={player}
              variant="bench"
              onClick={() => onSelect(player)}
              onDoubleClick={() => onDetail(player)}
            />
            <div className="flex min-w-0 flex-col gap-[5px] pr-2.5 [&_span]:text-[8px] [&_span]:leading-[1.3] [&_span]:text-[#c6c0c8] max-[760px]:[&_span]:text-[7px] [&_strong]:truncate [&_strong]:text-[9px] [&_strong]:font-[650] max-[760px]:[&_strong]:text-[8px]">
              <strong>
                {player.showNickname && player.nickname.trim()
                  ? player.nickname
                  : player.name}
              </strong>
              <span>
                #{player.number} ·{' '}
                {player.preferred[sport]
                  ? positionNames[player.preferred[sport]]
                  : 'Sin posición'}
              </span>
            </div>
            <button
              className="absolute top-1 right-1 cursor-pointer p-0.5 text-primary opacity-0 group-hover:opacity-100 focus-visible:opacity-100 max-[760px]:opacity-100"
              aria-label={`Asignar ${player.nickname}`}
              disabled={lineupActionsDisabled}
              onClick={() => onAssign(player.id)}
            >
              <Plus size={13} />
            </button>
          </div>
        ))}
      </DropTarget>
      {benchPlayers.length > 8 && (
        <div className="py-1 text-center text-[9px] text-[#c9c3cb]">
          + {benchPlayers.length - 8} más en el plantel
        </div>
      )}
    </section>
  )
}
