import { positionNames, sports } from '@/modules/lineups/config/sports'
import type { LineupMode, SportConfig } from '@/modules/lineups/types/lineup'
import { PlayerCard } from '@/modules/players/components/player-card'
import type { Player } from '@/modules/players/types/player'
import { Plus, X } from 'lucide-react'
export function PlayerDetailDialog({
  selectedPlayer,
  selectedPlayerPosition,
  mode,
  selectedPlayerEligible,
  config,
  assignedCount,
  onClose,
  onEdit,
  onBench,
  lineupActionsDisabled,
  onAssign,
}: {
  selectedPlayer: Player
  selectedPlayerPosition?: string
  mode: LineupMode
  selectedPlayerEligible: boolean
  config: SportConfig
  assignedCount: number
  onClose: () => void
  onEdit: () => void
  onBench: () => void
  lineupActionsDisabled: boolean
  onAssign: () => void
}) {
  const sport = config.key
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="player-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="player-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          className="absolute top-3 right-3 cursor-pointer text-[#ded8e0]"
          onClick={onClose}
          aria-label="Cerrar"
        >
          <X size={18} />
        </button>
        <div className="dialog-player">
          <PlayerCard player={selectedPlayer} variant="profile" />
          <div>
            <span className="section-kicker">PERFIL DEL JUGADOR</span>
            <h2 id="player-dialog-title">{selectedPlayer.name}</h2>
            <p>
              #{selectedPlayer.number} ·{' '}
              {selectedPlayer.nickname || 'Sin apodo'}
            </p>
            <p>
              {selectedPlayer.sports
                .map((key) => sports.find((item) => item.key === key)?.name)
                .filter(Boolean)
                .join(' · ') || 'Sin deportes asignados'}
            </p>
          </div>
        </div>
        {selectedPlayer.description.trim() && (
          <p className="mb-3 text-[11px] break-words whitespace-pre-wrap text-[#d8d2da]">
            {selectedPlayer.description}
          </p>
        )}
        <div className="flex flex-col gap-[9px] border-t border-[#3b353d] pt-3.5 [&_strong]:text-right [&_strong]:font-semibold [&_strong]:text-primary [&>div]:flex [&>div]:justify-between [&>div]:gap-3 [&>div]:border-b [&>div]:border-[#332e35] [&>div]:pb-[7px] [&>div]:text-[10px] [&>div]:text-[#d8d2da] [&>div:last-child]:border-b-0">
          <span className="section-kicker">
            POSICIONES PREFERIDAS · {config.name}
          </span>
          <div>
            <span>Preferida</span>
            <strong>
              {selectedPlayer.preferred[sport]
                ? `${selectedPlayer.preferred[sport]} · ${positionNames[selectedPlayer.preferred[sport] || '']}`
                : 'Sin preferencia'}
            </strong>
          </div>
          <div>
            <span>Asignación actual</span>
            <strong>
              {selectedPlayerPosition
                ? mode === 'free'
                  ? 'En cancha · modo libre'
                  : positionNames[selectedPlayerPosition] ||
                    selectedPlayerPosition
                : 'Disponible'}
            </strong>
          </div>
          <div>
            <span>Estado</span>
            <strong>
              {!selectedPlayerEligible
                ? 'No participa en este deporte'
                : selectedPlayerPosition
                  ? 'Titular'
                  : 'Disponible'}
            </strong>
          </div>
        </div>
        <div className="mt-[18px] flex flex-wrap gap-2 empty:hidden max-[760px]:[&>*]:min-w-[130px]">
          <button
            className="flex h-[38px] flex-1 cursor-pointer items-center justify-center gap-[7px] rounded-[5px] border border-[#49404a] text-[11px] font-bold text-foreground"
            onClick={onEdit}
          >
            Editar perfil
          </button>
          {selectedPlayerPosition ? (
            <button
              className="flex h-[38px] flex-1 cursor-pointer items-center justify-center gap-[7px] rounded-[5px] bg-primary text-[11px] font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
              disabled={lineupActionsDisabled}
              onClick={onBench}
            >
              Enviar al banquillo
            </button>
          ) : selectedPlayerEligible && assignedCount < config.max ? (
            <button
              className="flex h-[38px] flex-1 cursor-pointer items-center justify-center gap-[7px] rounded-[5px] bg-primary text-[11px] font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
              disabled={lineupActionsDisabled}
              onClick={onAssign}
            >
              Asignar a la cancha <Plus size={15} />
            </button>
          ) : null}
        </div>
      </section>
    </div>
  )
}
