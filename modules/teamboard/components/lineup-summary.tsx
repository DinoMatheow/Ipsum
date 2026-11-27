import { positionNames } from '@/modules/lineups/config/sports'
import type {
  Lineup,
  LineupMode,
  SportConfig,
} from '@/modules/lineups/types/lineup'
import { Check, Plus } from 'lucide-react'
export function LineupSummary({
  config,
  lineup,
  mode,
  assignedCount,
}: {
  config: SportConfig
  lineup: Lineup
  mode: LineupMode
  assignedCount: number
}) {
  return (
    <aside className="flex min-w-0 flex-col gap-[11px] max-[1120px]:hidden">
      <section className="rounded-[7px] border border-[#343039] bg-card px-3 py-[13px]">
        <div className="flex items-center justify-between [&_.section-kicker]:text-[8px]">
          <span className="section-kicker">COLABORACIÓN</span>
          <span className="connection-state">
            <i /> DEMO
          </span>
        </div>
        <div className="mt-2.5 border-t border-[#37313a] pt-[9px] text-[9px] leading-[1.5] text-[#d0cad2]">
          Los indicadores de presencia son demostrativos. Los cambios de
          alineación se guardan localmente.
        </div>
      </section>
      <section className="rounded-[7px] border border-[#343039] bg-card px-3 py-[13px]">
        <div className="flex items-center justify-between [&_.section-kicker]:text-[8px]">
          <span className="section-kicker">RESUMEN · {config.name}</span>
        </div>
        <div className="summary-progress">
          <div className="progress-ring">
            <span>
              {assignedCount}
              <small>/{config.max}</small>
            </span>
          </div>
          <div>
            <strong>
              {assignedCount === config.max
                ? 'Equipo completo'
                : `${config.max - assignedCount} por asignar`}
            </strong>
            <small>Máximo {config.max} titulares</small>
          </div>
        </div>
        {mode === 'tactical' ? (
          <div className="summary-positions">
            {config.positions.map((position) => (
              <div
                key={position}
                className={lineup[position] ? 'position-done' : ''}
              >
                <span>
                  {lineup[position] ? <Check size={11} /> : <Plus size={11} />}
                </span>
                {positionNames[position]}
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-2.5 border-t border-[#37313a] pt-[9px] text-[9px] leading-[1.5] text-[#d0cad2]">
            Modo libre · {assignedCount} jugadores ubicados en la cancha
          </div>
        )}
      </section>
    </aside>
  )
}
