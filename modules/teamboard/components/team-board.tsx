'use client'

import { BoardToolbar } from '@/modules/lineups/components/board-toolbar'
import { TacticalBoard } from '@/modules/lineups/components/tactical-board'
import { positionNames } from '@/modules/lineups/config/sports'
import { useLineup } from '@/modules/lineups/hooks/use-lineup'
import { useLineupDnd } from '@/modules/lineups/hooks/use-lineup-dnd'
import { useLineupSelection } from '@/modules/lineups/hooks/use-lineup-selection'
import { canPlay, playerSlot } from '@/modules/lineups/operations'
import type { SportKey } from '@/modules/lineups/types/lineup'
import { PlayerBench } from '@/modules/players/components/player-bench'
import { PlayerCard } from '@/modules/players/components/player-card'
import { PlayerDetailDialog } from '@/modules/players/components/player-detail-dialog'
import { PlayerEditor } from '@/modules/players/components/player-editor'
import { PlayerList } from '@/modules/players/components/player-list'
import type { Player } from '@/modules/players/types/player'
import { DndContext, DragOverlay } from '@dnd-kit/core'
import { Activity, Check, Clipboard, Users, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { LineupSummary } from './lineup-summary'
import { SportsTabs } from './sports-tabs'
import { TeamHeader } from './team-header'

export default function TeamBoard() {
  const [sport, setSport] = useState<SportKey>('football')
  const [profileId, setProfileId] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [mobilePool, setMobilePool] = useState(false)
  const [shareMessage, setShareMessage] = useState(false)

  const board = useLineup(sport)
  const {
    config,
    lineup,
    lineups,
    mode,
    formation,
    points,
    roster,
    usedIds,
    eligible,
    bench,
  } = board
  const selection = useLineupSelection(lineup, (slot, id) => {
    const assigned = board.assign(slot, id)
    if (assigned) setProfileId(null)
    return assigned
  })
  const { clear: clearSelection } = selection
  const clicks = usePlayerClicks()
  const dnd = useLineupDnd({
    mode,
    onAssign: selection.apply,
    onBench: board.putOnBench,
    onPlace: (id, point, halfWidth, halfHeight) => {
      if (board.place(id, point, halfWidth, halfHeight)) {
        clearSelection()
        setProfileId(null)
      }
    },
  })
  const { courtRef, activeId, ...dndProps } = dnd
  const activePlayer = roster.find((player) => player.id === activeId)
  const profile = roster.find((player) => player.id === profileId)

  useEffect(() => {
    const cancel = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      clearSelection()
      setProfileId(null)
      setEditing(false)
      setMobilePool(false)
    }
    const clearOutside = (event: PointerEvent) => {
      if (
        event.target instanceof Element &&
        !event.target.closest('[data-selection-area]')
      )
        clearSelection()
    }
    window.addEventListener('keydown', cancel)
    window.addEventListener('pointerdown', clearOutside)
    return () => {
      window.removeEventListener('keydown', cancel)
      window.removeEventListener('pointerdown', clearOutside)
    }
  }, [clearSelection])

  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href)
    } catch {
      // The link is still available in the browser address bar.
    }
    setShareMessage(true)
    window.setTimeout(() => setShareMessage(false), 2200)
  }

  const openProfile = (player: Player) =>
    clicks.double(() => setProfileId(player.id))
  const selectPlayer = (player: Player) =>
    clicks.single(() => selection.selectRosterPlayer(player))
  const closeProfile = () => setProfileId(null)

  return (
    <DndContext id="teamboard" {...dndProps}>
      <div className="min-h-screen min-w-0 bg-[radial-gradient(ellipse_at_52%_36%,#f3a6c113,transparent_50%),#101014]">
        <TeamHeader onShare={share} />
        <main className="mx-auto max-w-[1500px] min-w-0 px-[5%] pt-[25px] pb-9 max-[1120px]:px-[3%] max-[1120px]:pt-6 max-[1120px]:pb-8 max-[760px]:px-3.5 max-[760px]:pt-[19px] max-[760px]:pb-7 min-[1500px]:px-[50px]">
          <div className="page-intro">
            <div>
              <div className="eyebrow">
                <span>ESPACIO DEL EQUIPO</span>
                <span className="eyebrow-line" />
                <span className="demo-label">
                  <span /> DEMO EN VIVO
                </span>
              </div>
              <h1>
                El equipo, <em>en juego.</em>
              </h1>
              <p>Arma la alineación. El plan lo hacemos juntos.</p>
            </div>
            <button
              className="mobile-pool-toggle"
              onClick={() => setMobilePool(true)}
            >
              <Users size={16} /> Plantel <span>{eligible.length}</span>
            </button>
          </div>
          <SportsTabs
            sport={sport}
            lineups={lineups}
            onSportChange={(next) => {
              clicks.cancel()
              setSport(next)
              setProfileId(null)
              clearSelection()
            }}
          />
          <div className="grid min-w-0 grid-cols-[220px_minmax(420px,1fr)_205px] items-start gap-5 max-[1120px]:grid-cols-[200px_minmax(390px,1fr)] max-[1120px]:gap-4 max-[760px]:flex max-[760px]:flex-col max-[760px]:gap-3 min-[1500px]:grid-cols-[245px_minmax(500px,1fr)_220px] min-[1500px]:gap-6">
            <PlayerList
              config={config}
              eligible={eligible}
              usedIds={usedIds}
              selectedId={profileId ?? undefined}
              mobileOpen={mobilePool}
              onClose={() => setMobilePool(false)}
              onEdit={() => {
                if (profile) setEditing(true)
              }}
              onSelect={selectPlayer}
              onSelectMobile={(player) => {
                selection.selectRosterPlayer(player)
                setMobilePool(false)
              }}
              onDetail={openProfile}
            />
            <section className="min-w-0 max-[760px]:w-full">
              <BoardToolbar
                config={config}
                mode={mode}
                formation={formation}
                onModeChange={board.setMode}
                onFormationChange={board.setFormation}
                onRotate={board.rotate}
                onClear={() => {
                  if (
                    window.confirm(`¿Limpiar la alineación de ${config.name}?`)
                  )
                    board.clear()
                }}
              />
              {(selection.player || selection.slot) && (
                <div className="selection-prompt" role="status">
                  {selection.player
                    ? 'Jugador seleccionado. Elige otro jugador o una posición disponible'
                    : `Elige un jugador para ${positionNames[selection.slot ?? '']}.`}
                  <button
                    onClick={clearSelection}
                    aria-label="Cancelar selección"
                  >
                    <X size={13} />
                  </button>
                </div>
              )}
              <TacticalBoard
                config={config}
                lineup={lineup}
                mode={mode}
                formation={formation}
                points={points}
                roster={roster}
                selectedId={selection.player?.id}
                courtRef={courtRef}
                onPlayerSelect={(player, slot) =>
                  clicks.single(() => selection.selectFieldPlayer(player, slot))
                }
                onPlayerDetail={openProfile}
                onSlotSelect={selection.selectSlot}
              />
              <PlayerBench
                benchPlayers={bench}
                sport={sport}
                onOpenRoster={() => setMobilePool(true)}
                onSelect={selectPlayer}
                onDetail={openProfile}
                onAssign={(id) => {
                  board.assignFirstOpen(id)
                  clearSelection()
                  closeProfile()
                }}
              />
              <div className="board-footer">
                <span>
                  <Activity size={14} />{' '}
                  <strong>
                    {usedIds.size}/{config.max}
                  </strong>{' '}
                  titulares
                </span>
                <span className="footer-divider" />
                <span>{bench.length} disponibles</span>
                <span className="footer-right">
                  <span className="sync-check">
                    <Check size={10} />
                  </span>{' '}
                  Guardado en este dispositivo
                </span>
              </div>
            </section>
            <LineupSummary
              config={config}
              lineup={lineup}
              mode={mode}
              assignedCount={usedIds.size}
            />
          </div>
        </main>
        <footer className="app-footer">
          <span>
            TEAMBOARD <i>·</i> HECHO PARA JUGAR JUNTOS
          </span>
          <span>Datos guardados localmente</span>
        </footer>
      </div>
      <DragOverlay>
        {activePlayer && <PlayerCard player={activePlayer} variant="pitch" />}
      </DragOverlay>
      {profile &&
        (editing ? (
          <div className="modal-backdrop" onClick={() => setEditing(false)}>
            <PlayerEditor
              key={profile.id}
              player={profile}
              onCancel={() => setEditing(false)}
              onSave={(updated) => {
                board.savePlayer(updated)
                clearSelection()
                setEditing(false)
              }}
            />
          </div>
        ) : (
          <PlayerDetailDialog
            config={config}
            selectedPlayer={profile}
            selectedPlayerPosition={playerSlot(lineup, profile.id)}
            selectedPlayerEligible={canPlay(profile, sport)}
            assignedCount={usedIds.size}
            onClose={closeProfile}
            onEdit={() => setEditing(true)}
            onBench={() => {
              board.putOnBench(profile.id)
              closeProfile()
            }}
            onAssign={() => {
              board.assignFirstOpen(profile.id)
              clearSelection()
              closeProfile()
            }}
          />
        ))}
      {shareMessage && (
        <div className="toast">
          <Clipboard size={14} /> Enlace copiado al portapapeles
        </div>
      )}
    </DndContext>
  )
}

function usePlayerClicks() {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  function cancel() {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }
  useEffect(() => cancel, [])
  return {
    cancel,
    single: (action: () => void) => {
      cancel()
      timer.current = setTimeout(action, 220)
    },
    double: (action: () => void) => {
      cancel()
      action()
    },
  }
}
