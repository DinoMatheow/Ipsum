import type { LineupMode, SportConfig } from '@/modules/lineups/types/lineup'
import { ChevronDown, RotateCw, X } from 'lucide-react'
import { formations } from '../config/football'
const modeButton =
  'h-6 cursor-pointer rounded-[3px] px-2 text-[9px] text-[#c4bec6] focus-visible:outline-primary aria-pressed:bg-primary aria-pressed:font-bold aria-pressed:text-primary-foreground max-[760px]:h-[22px] max-[760px]:px-1.5 max-[760px]:text-[8px]'

export function BoardToolbar({
  config,
  mode,
  formation,
  lineupActionsDisabled,
  onModeChange,
  onFormationChange,
  onRotate,
  onClear,
}: {
  config: SportConfig
  mode: LineupMode
  formation: string
  lineupActionsDisabled: boolean
  onModeChange: (mode: LineupMode) => void
  onFormationChange: (formation: string) => void
  onRotate: () => void
  onClear: () => void
}) {
  const sport = config.key
  return (
    <div className="mb-[9px] flex min-h-[42px] items-center justify-between gap-2 max-[760px]:mb-2 max-[760px]:items-end">
      <div>
        <div className="section-kicker">
          TABLERO TÁCTICO{' '}
          <span className="ml-1 inline-block size-[5px] rounded-full bg-primary align-[2px]" />
        </div>
        <h2 className="mt-[5px] text-[17px] font-bold tracking-[-.5px] max-[760px]:text-[15px] max-[380px]:text-sm">
          {config.name}{' '}
          <span className="mx-1 font-normal text-[#8e8790]">/</span>{' '}
          <span className="text-[11px] font-[450] tracking-normal text-[#c6c0c8] max-[760px]:text-[9px] max-[380px]:text-[8px]">
            {mode === 'free'
              ? 'Modo libre'
              : sport === 'football'
                ? `Formación ${formation}`
                : sport === 'basketball'
                  ? 'Media cancha'
                  : 'Rotación inicial'}
          </span>
        </h2>
      </div>
      <div className="flex items-center gap-1.5 max-[760px]:flex-wrap max-[760px]:justify-end max-[760px]:gap-[3px]">
        <div
          className="flex h-[30px] items-center rounded-[5px] border border-[#3b353d] bg-[#17171c] p-0.5 max-[760px]:h-7"
          role="group"
          aria-label="Modo de alineación"
        >
          <button
            disabled={lineupActionsDisabled}
            aria-pressed={mode === 'tactical'}
            className={modeButton}
            onClick={() => onModeChange('tactical')}
          >
            Táctico
          </button>
          <button
            disabled={lineupActionsDisabled}
            aria-pressed={mode === 'free'}
            className={modeButton}
            onClick={() => onModeChange('free')}
          >
            Libre
          </button>
        </div>
        {sport === 'football' && mode === 'tactical' && (
          <label className="relative flex h-[30px] items-center gap-2 rounded border border-[#433941] bg-[#201a20] px-2 text-[10px] text-[#f7d8e3] focus-within:border-primary max-[760px]:h-7 max-[760px]:px-1.5 max-[760px]:text-[9px]">
            <span>{formation}</span>
            <ChevronDown size={13} />
            <select
              disabled={lineupActionsDisabled}
              aria-label="Formación"
              className="absolute inset-0 w-full cursor-pointer opacity-0 [&_option]:bg-card [&_option]:text-white"
              value={formation}
              onChange={(event) => onFormationChange(event.target.value)}
            >
              {Object.keys(formations).map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
        )}
        {sport === 'volleyball' && (
          <button
            className="flex h-[30px] cursor-pointer items-center gap-[7px] rounded-[5px] border border-[#343039] bg-card px-2 text-[9px] text-[#e3dce4] focus-visible:outline-primary enabled:hover:border-primary disabled:cursor-not-allowed disabled:opacity-50 max-[760px]:h-7 max-[760px]:px-1.5"
            disabled={lineupActionsDisabled}
            onClick={onRotate}
          >
            <RotateCw size={14} /> Rotar
          </button>
        )}
        <button
          className="flex h-[30px] cursor-pointer items-center gap-[7px] rounded-[5px] border border-transparent px-2 text-[9px] text-[#e3dce4] focus-visible:outline-primary enabled:hover:border-primary disabled:cursor-not-allowed disabled:opacity-50 max-[760px]:h-7 max-[760px]:w-[29px] max-[760px]:justify-center max-[760px]:gap-0 max-[760px]:px-0 max-[760px]:text-[0px]"
          disabled={lineupActionsDisabled}
          onClick={onClear}
        >
          <X size={14} /> Limpiar
        </button>
      </div>
    </div>
  )
}
