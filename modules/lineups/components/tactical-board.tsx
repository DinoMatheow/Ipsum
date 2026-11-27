import { DraggablePlayerCard } from '@/modules/players/components/draggable-player-card'
import type { Player } from '@/modules/players/types/player'
import type { RefObject } from 'react'
import { footballSlots } from '../config/football'
import type { Lineup, LineupMode, Point, SportConfig } from '../types/lineup'
import { DropTarget } from './drop-target'
import { EmptySlot } from './empty-slot'
import { BasketballField } from './fields/basketball-field'
import { FootballField } from './fields/football-field'
import { VolleyballField } from './fields/volleyball-field'

const fields = {
  football: FootballField,
  basketball: BasketballField,
  volleyball: VolleyballField,
}

type TacticalBoardProps = {
  config: SportConfig
  lineup: Lineup
  mode: LineupMode
  formation: string
  points: Record<string, Point>
  roster: Player[]
  selectedId?: string
  courtRef: RefObject<HTMLDivElement | null>
  onPlayerSelect: (player: Player, slot: string) => void
  onPlayerDetail: (player: Player) => void
  onSlotSelect: (slot: string) => void
}

export function TacticalBoard({
  config,
  lineup,
  mode,
  formation,
  points,
  roster,
  selectedId,
  courtRef,
  onPlayerSelect,
  onPlayerDetail,
  onSlotSelect,
}: TacticalBoardProps) {
  const Field = fields[config.key]
  const slots =
    config.key === 'football' && mode === 'tactical'
      ? footballSlots(formation)
      : config.positions.map((id) => ({ id, point: config.points[id] }))

  return (
    <div className="rounded-lg border border-[#343039] bg-card p-1.5 shadow-[0_12px_35px_#0004] max-[760px]:p-1">
      <DropTarget
        id="court"
        className="relative aspect-[1.67] max-h-[440px] min-h-[285px] w-full touch-none overflow-hidden rounded-sm max-[1120px]:min-h-[290px] max-[760px]:aspect-[1.12] max-[760px]:max-h-none max-[760px]:min-h-0 max-[380px]:aspect-[1.04] min-[1500px]:max-h-[470px]"
        data-selection-area
      >
        <div ref={courtRef} className="absolute inset-0 overflow-hidden">
          <Field />
          <span className="court-label">
            {config.key === 'volleyball' ? 'NUESTRO LADO' : 'TEAMBOARD · LOCAL'}
          </span>
          {slots.map(({ id, point }) => {
            const player = roster.find((entry) => entry.id === lineup[id])
            const location =
              mode === 'free' && player ? (points[player.id] ?? point) : point
            return (
              <DropTarget
                key={id}
                id={`slot:${id}`}
                className="absolute z-[2] grid min-h-20 min-w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[10px] data-[over]:bg-primary/20 data-[over]:shadow-[0_0_0_2px_#f7d7e2,0_0_18px_#f3a6c188] data-[over]:outline data-[over]:outline-primary data-[over]:outline-dashed max-[760px]:min-h-[63px] max-[760px]:min-w-[46px] max-[380px]:min-h-[57px] max-[380px]:min-w-[42px]"
                style={{ left: `${location.x}%`, top: `${location.y}%` }}
              >
                {player ? (
                  <DraggablePlayerCard
                    player={player}
                    position={id}
                    variant="pitch"
                    selected={selectedId === player.id}
                    onClick={() => onPlayerSelect(player, id)}
                    onDoubleClick={() => onPlayerDetail(player)}
                  />
                ) : (
                  <EmptySlot slot={id} onSelect={() => onSlotSelect(id)} />
                )}
              </DropTarget>
            )
          })}
          <span className="court-direction">
            ATAQUE <span>→</span>
          </span>
        </div>
      </DropTarget>
      <div className="court-legend">
        <span>
          <i /> Titular
        </span>
        <span>
          <i className="legend-empty" /> Posición libre
        </span>
        <span className="drag-note">
          Arrastra, toca para seleccionar e intercambiar
        </span>
      </div>
    </div>
  )
}
