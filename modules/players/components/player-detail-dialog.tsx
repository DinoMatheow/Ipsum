
import { positionNames, sports } from '@/modules/lineups/config/sports'
import type {
  LineupMode,
  SportConfig,
} from '@/modules/lineups/types/lineup'
import { PlayerCard } from '@/modules/players/components/player-card'
import { PlayerGif } from './player-gif'
import { usePlayerGif } from '../hooks/use-player-gif'
import type { Player } from '@/modules/players/types/player'
import {
  Plus,
  X,
  Pencil,
  ArrowDownToLine,
  Trophy,
  MapPin,
  UserRound,
  Hash,
} from 'lucide-react'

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
  const gif = usePlayerGif(selectedPlayer.id)
  const sport = config.key

  const nickname = selectedPlayer.nickname?.trim()

  const displayName =
    selectedPlayer.showNickname && nickname
      ? nickname
      : selectedPlayer.name

  const playerSports = sports.filter(({ key }) =>
    selectedPlayer.sports.includes(key),
  )

  const preferredPosition = selectedPlayer.preferred[sport]

  const currentPosition = selectedPlayerPosition
    ? mode === 'free'
      ? 'En cancha · modo libre'
      : positionNames[selectedPlayerPosition] ||
        selectedPlayerPosition
    : 'Disponible'

  const status = !selectedPlayerEligible
    ? 'No participa en este deporte'
    : selectedPlayerPosition
      ? 'Titular'
      : 'Disponible'

  return (
    <div
      className="
        fixed inset-x-0 top-0 z-20 grid h-dvh
        grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)]
        place-items-center bg-[#08070bd9]
        pt-[max(0.5rem,env(safe-area-inset-top))]
        pr-[max(0.5rem,env(safe-area-inset-right))]
        pb-[max(0.5rem,env(safe-area-inset-bottom))]
        pl-[max(0.5rem,env(safe-area-inset-left))]
      "
      onClick={onClose}
    >
      <section
        className="
          relative isolate
          flex max-h-full w-full
          max-w-[820px] flex-col
          overflow-x-hidden overflow-y-auto overscroll-contain
          rounded-2xl border border-pink-200/15
          bg-[#171419]
          shadow-[0_24px_80px_#00000080]
          sm:rounded-3xl
        "
        role="dialog"
        aria-modal="true"
        aria-labelledby="player-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Encabezado */}
        <header
          className="
            sticky top-0 z-30 flex shrink-0 items-center justify-between gap-3
            border-b border-white/10 bg-[#171419]
            px-3 py-2 sm:px-6
          "
        >
          <div className="flex items-center gap-3">
            <div
              className="
                grid size-9 place-items-center
                rounded-xl border border-pink-300/20
                bg-pink-300/10 text-pink-200
              "
            >
              <UserRound size={17} />
            </div>

            <div>
              <span
                className="
                  text-[10px] font-bold uppercase
                  tracking-[0.22em] text-pink-300
                "
              >
                IPSUM
              </span>

              <p className="text-xs text-zinc-400">
                Perfil del jugador
              </p>
            </div>
          </div>

          <button
            type="button"
            className="
              grid size-11 shrink-0 cursor-pointer touch-manipulation place-items-center
              rounded-full border border-white/10
              bg-white/5 text-zinc-300
              transition-colors hover:bg-white/10
              hover:text-white focus-visible:outline-2 focus-visible:outline-pink-300
            "
            onClick={onClose}
            aria-label="Cerrar"
          >
            <X size={18} />
          </button>
        </header>

        {/* Contenido principal */}
        <div
          className="
            grid shrink-0 grid-cols-1 items-start gap-4 px-2 py-3
            sm:gap-6 sm:p-6
            md:grid-cols-[minmax(0,300px)_minmax(0,1fr)]
          "
        >
          {/* Tarjeta principal */}
          <div
            className="
              relative flex min-w-0 flex-col items-center
              justify-center gap-4 overflow-hidden
              rounded-2xl border border-white/5
              bg-[#1e1820] px-1 py-3 sm:px-2 sm:py-5
            "
          >
            {/* Iluminación decorativa */}
            <div
              aria-hidden="true"
              className="
                pointer-events-none absolute inset-0
                bg-[radial-gradient(ellipse_at_center,#f9a8d426_0%,transparent_70%)]
              "
            />

            <div
              className="
                relative z-10 w-full max-w-[280px]
                drop-shadow-[0_12px_20px_#00000060]
              "
            >
              <PlayerCard
                player={selectedPlayer}
                variant="detail"
                position={
                  mode === 'free'
                    ? preferredPosition
                    : selectedPlayerPosition ||
                      preferredPosition
                }
              />
            </div>

            <span
              className="
                relative z-10 text-center text-[10px]
                font-semibold uppercase
                tracking-[0.3em] text-pink-200/60
              "
            >
              IPSUM · PLAYER EDITION
            </span>
          </div>

          {/* Información del jugador */}
          <div className="flex min-w-0 flex-col gap-4 [overflow-wrap:anywhere]">
            <div>
              <div
                className="
                  mb-2 flex items-center gap-2
                  text-xs font-bold uppercase
                  tracking-widest text-pink-300
                "
              >
                <Hash size={14} />
                Dorsal {selectedPlayer.number}
              </div>

              <h2
                id="player-dialog-title"
                className="
                  break-words text-3xl font-black
                  uppercase leading-none tracking-tight
                  text-white sm:text-4xl
                "
              >
                {displayName}
              </h2>

              {displayName !== selectedPlayer.name && (
                <p className="mt-2 text-sm text-zinc-400">
                  {selectedPlayer.name}
                </p>
              )}

              {nickname && displayName !== nickname && (
                <p className="mt-1 text-xs text-pink-200/70">
                  Apodo: {nickname}
                </p>
              )}

              {/* Estado del jugador */}
              <div
                className={`
                  mt-4 inline-flex items-center gap-2
                  rounded-full border px-3 py-1.5
                  text-[11px] font-semibold
                  ${
                    !selectedPlayerEligible
                      ? 'border-zinc-500/20 bg-zinc-500/10 text-zinc-400'
                      : selectedPlayerPosition
                        ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300'
                        : 'border-pink-300/20 bg-pink-300/10 text-pink-200'
                  }
                `}
              >
                <span
                  className="
                    size-1.5 rounded-full bg-current
                  "
                />
                {status}
              </div>
            </div>

            {/* Deportes */}
            <div className="border-t border-white/10 pt-4">
              <h3
                className="
                  mb-3 flex items-center gap-2
                  text-[11px] font-bold uppercase
                  tracking-widest text-zinc-400
                "
              >
                <Trophy size={14} />
                Disciplinas deportivas
              </h3>

              <div className="flex flex-wrap gap-2">
                {playerSports.map((item) => (
                  <span
                    key={item.key}
                    className={`
                      rounded-lg border px-3 py-2
                      text-xs font-semibold
                      ${
                        item.key === sport
                          ? 'border-pink-300/30 bg-pink-300/15 text-pink-200'
                          : 'border-white/10 bg-white/5 text-zinc-300'
                      }
                    `}
                  >
                    {item.name}
                  </span>
                ))}

                {playerSports.length === 0 && (
                  <p className="text-sm text-zinc-500">
                    Sin deportes asignados
                  </p>
                )}
              </div>
            </div>

            {/* Posiciones */}
            <div className="border-t border-white/10 pt-4">
              <h3
                className="
                  mb-3 flex items-center gap-2
                  text-[11px] font-bold uppercase
                  tracking-widest text-zinc-400
                "
              >
                <MapPin size={14} />
                Posiciones · {config.name}
              </h3>

              <div className="grid grid-cols-1 gap-2">
                <div
                  className="
                    flex flex-col gap-1 rounded-xl
                    border border-white/5
                    bg-white/[0.035] p-3
                  "
                >
                  <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                    Posición preferida
                  </span>

                  <strong className="text-sm font-semibold text-pink-200">
                    {preferredPosition
                      ? `${preferredPosition} · ${
                          positionNames[preferredPosition] ||
                          preferredPosition
                        }`
                      : 'Sin preferencia'}
                  </strong>
                </div>

                <div
                  className="
                    flex flex-col gap-1 rounded-xl
                    border border-white/5
                    bg-white/[0.035] p-3
                  "
                >
                  <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                    Asignación actual
                  </span>

                  <strong className="text-sm font-semibold text-white">
                    {currentPosition}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          <div className="min-w-0 md:col-span-2">
            <PlayerGif
              key={selectedPlayer.id}
              media={!gif.isError && gif.data?.url ? {
                src: gif.data.url,
                version: gif.data.version ?? undefined,
                description: `GIF destacado de ${displayName}`,
              } : undefined}
              loading={gif.isPending}
              error={gif.error?.message}
            />
          </div>

          {/* Descripción */}
          {selectedPlayer.description.trim() && (
            <div
              className="
                min-w-0 rounded-xl border border-white/10
                bg-white/[0.025] p-4
                md:col-span-2
              "
            >
              <h3
                className="
                  mb-2 text-[11px] font-bold uppercase
                  tracking-widest text-pink-200
                "
              >
                Sobre el jugador
              </h3>

              <p
                className="
                  whitespace-pre-wrap [overflow-wrap:anywhere]
                  text-sm leading-relaxed text-zinc-300
                "
              >
                {selectedPlayer.description}
              </p>
            </div>
          )}
        </div>

        {/* Acciones */}
        <footer
          className="
            flex shrink-0 flex-col gap-2
            border-t border-white/10
            bg-[#1c181e] p-3
            sm:flex-row sm:p-5
          "
        >
          <button
            type="button"
            className="
              flex min-h-11 min-w-0 flex-1 cursor-pointer touch-manipulation
              items-center justify-center gap-2
              rounded-xl border border-white/15
              bg-white/5 px-4 text-sm font-semibold
              text-zinc-200 transition-colors
              hover:border-pink-300/40
              hover:bg-pink-300/10
              focus-visible:outline-2 focus-visible:outline-pink-300
            "
            onClick={onEdit}
          >
            <Pencil size={16} />
            Editar perfil
          </button>

          {selectedPlayerPosition ? (
            <button
              type="button"
              className="
                flex min-h-11 min-w-0 flex-1 cursor-pointer touch-manipulation
                items-center justify-center gap-2
                rounded-xl bg-primary px-4
                text-sm font-bold text-primary-foreground
                transition-colors hover:bg-primary/90
                focus-visible:outline-2 focus-visible:outline-pink-300
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
              disabled={lineupActionsDisabled}
              onClick={onBench}
            >
              <ArrowDownToLine size={16} />
              Enviar al banquillo
            </button>
          ) : selectedPlayerEligible &&
            assignedCount < config.max ? (
            <button
              type="button"
              className="
                flex min-h-11 min-w-0 flex-1 cursor-pointer touch-manipulation
                items-center justify-center gap-2
                rounded-xl bg-primary px-4
                text-sm font-bold text-primary-foreground
                transition-colors hover:bg-primary/90
                focus-visible:outline-2 focus-visible:outline-pink-300
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
              disabled={lineupActionsDisabled}
              onClick={onAssign}
            >
              <Plus size={17} />
              Asignar a la cancha
            </button>
          ) : null}
        </footer>
      </section>
    </div>
  )
}
