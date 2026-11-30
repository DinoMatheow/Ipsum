'use client'
import { appName } from '@/lib/brand'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/shared/error-state'
import { BoardToolbar } from '@/modules/lineups/components/board-toolbar'
import { TacticalBoard } from '@/modules/lineups/components/tactical-board'
import { useQueryClient } from '@tanstack/react-query'
import { lineupQueryKey } from '@/modules/lineups/queries'
import type { LineupSnapshot } from '@/modules/lineups/types/lineup'
import { positionNames } from '@/modules/lineups/config/sports'
import { useLineup } from '@/modules/lineups/hooks/use-lineup'
import { useLineupDnd } from '@/modules/lineups/hooks/use-lineup-dnd'
import { useLineupSelection } from '@/modules/lineups/hooks/use-lineup-selection'
import { canPlay, playerSlot } from '@/modules/lineups/operations'
import type { SportKey } from '@/modules/lineups/types/lineup'
import { PlayerAvatarUpload } from '@/modules/players/components/player-avatar-upload'
import { PlayerBench } from '@/modules/players/components/player-bench'
import { PlayerCard } from '@/modules/players/components/player-card'
import { PlayerDetailDialog } from '@/modules/players/components/player-detail-dialog'
import { PlayerEditor } from '@/modules/players/components/player-editor'
import { PlayerList } from '@/modules/players/components/player-list'
import { useUploadAvatar } from '@/modules/players/hooks/use-upload-avatar'
import { useUpdatePlayer } from '@/modules/players/hooks/use-update-player'
import { playerEditingDisabledMessage } from '@/modules/players/profile-settings'
import type { Player, UpdatePlayer } from '@/modules/players/types/player'
import { DndContext, DragOverlay } from '@dnd-kit/core'
import { Activity, Check, Clipboard, Users, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { LineupSummary } from './lineup-summary'
import { SportsTabs } from './sports-tabs'
import { TeamHeader } from './team-header'
import { boardPerf } from '../performance'
import { identityForSport, useBoardView } from '../hooks/use-board-view'
import { useTeamRealtime } from '../hooks/use-team-realtime'

export default function TeamBoard({ signedIn }: { signedIn: boolean }) {
  const [logoutError, setLogoutError] = useState(false)
  const loggingOut = useRef(false)
  const view = useBoardView()
  const { identity } = view
  const { sport, mode, formation } = identity
  const queryClient = useQueryClient()
  const [profileId, setProfileId] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [mobilePool, setMobilePool] = useState(false)
  const [shareMessage, setShareMessage] = useState(false)

  const [staleDrop, setStaleDrop] = useState(false)
  const connection = useTeamRealtime()
  const board = useLineup(identity, connection.live, view.ready)
  const { version, optimistic } = board
  useEffect(() => {
    if (version !== undefined) {
      boardPerf(optimistic ? 'lineups.optimistic.render' : 'lineups.render', {
        sport,
        mode,
        formation,
        version,
      })
    }
  }, [sport, mode, formation, version, optimistic])
  const memberRejected =
    board.remote.error?.status === 401 || board.players.error?.cause === 401
  useEffect(() => {
    if (signedIn && memberRejected) window.location.replace('/login')
  }, [memberRejected, signedIn])
  const lineupActionsDisabled = !board.canEdit
  const updatePlayer = useUpdatePlayer()
  const uploadAvatar = useUploadAvatar()
  const saveInProgress = useRef(false)
  const rosterLoading = board.players.isPending
  const rosterUnavailable = !board.players.data && board.players.isError
  const retryRoster = () => void board.players.refetch()
  const {
    config,
    lineup,
    points,
    roster,
    usedIds,
    eligible,
    bench,
  } = board
  const selection = useLineupSelection(lineup, mode, (slot, id) => {
    const assigned = board.assign(slot, id)
    if (assigned) setProfileId(null)
    return assigned
  })
  const { clear: clearSelection } = selection
  const clicks = usePlayerClicks()
  const dnd = useLineupDnd({
    mode,
    revision: JSON.stringify([sport, mode, formation, board.version, board.saving]),
    onStaleDrop: () => setStaleDrop(true),
    onAssign: selection.apply,
    onBench: (id) => {
      board.putOnBench(id)
      if (selection.player?.id === id) clearSelection()
    },
    onPlace: (id, point, bounds) => {
      if (board.place(id, point, bounds)) {
        clearSelection()
        setProfileId(null)
      }
    },
  })
  const {
    courtRef,
    pitchCardRef,
    cardBounds,
    placeOnCourt,
    activeId,
    ...dndProps
  } = dnd
  const activePlayer = roster.find((player) => player.id === activeId)
  const profile = roster.find((player) => player.id === profileId)

  useEffect(() => {
    const cancel = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || saveInProgress.current) return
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

  function startEditing() {
    updatePlayer.reset()
    uploadAvatar.reset()
    setEditing(true)
  }

  function closeEditor() {
    if (!saveInProgress.current) setEditing(false)
  }

  async function savePlayer(id: string, draft: UpdatePlayer) {
    if (saveInProgress.current) return
    saveInProgress.current = true
    try {
      await updatePlayer.mutateAsync({ id, draft })
      clearSelection()
      setEditing(false)
    } catch {
      // The mutation exposes the error to the editor and the draft stays mounted.
    } finally {
      saveInProgress.current = false
    }
  }

  async function saveAvatar(id: string, file: File) {
    if (saveInProgress.current) return false
    saveInProgress.current = true
    try {
      await uploadAvatar.mutateAsync({ id, file })
      return true
    } catch {
      return false
    } finally {
      saveInProgress.current = false
    }
  }

  async function logout() {
    if (loggingOut.current) return
    loggingOut.current = true
    setLogoutError(false)
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' })
      if (!response.ok) throw new Error('No se pudo cerrar sesión')
      window.location.replace('/login')
    } catch {
      setLogoutError(true)
      loggingOut.current = false
    }
  }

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

  function changeView(change: () => void) {
    clicks.cancel()
    setEditing(false)
    setStaleDrop(false)
    setProfileId(null)
    clearSelection()
    change()
  }

  function starterCount(key: SportKey) {
    if (key === sport) return usedIds.size
    const snapshot = queryClient.getQueryData<LineupSnapshot>(
      lineupQueryKey(identityForSport(view.view, key)),
    )
    if (!snapshot) return undefined
    const eligibleIds = new Set(roster.filter((player) => canPlay(player, key)).map(({ id }) => id))
    return Object.values(snapshot.lineup.lineup).filter((id) => id && eligibleIds.has(id)).length
  }

  return (
    <DndContext id="teamboard" {...dndProps}>
      <div className="min-h-screen min-w-0 bg-[radial-gradient(ellipse_at_52%_36%,#f3a6c113,transparent_50%),#101014]">
        <TeamHeader onShare={share} onLogout={signedIn ? logout : undefined} />
        {logoutError && (
          <div role="alert" className="toast">
            No se pudo cerrar sesión. Vuelve a intentar.
          </div>
        )}
        <main className="mx-auto max-w-[1500px] min-w-0 px-[5%] pt-[25px] pb-9 max-[1120px]:px-[3%] max-[1120px]:pt-6 max-[1120px]:pb-8 max-[760px]:px-3.5 max-[760px]:pt-[19px] max-[760px]:pb-7 min-[1500px]:px-[50px]">
          <div className="page-intro">
            <div>
              <div className="eyebrow">
                <span>ESPACIO DEL EQUIPO</span>
                <span className="eyebrow-line" />
                <span className="demo-label">
                  {connection.live && <span />}{' '}
                  {signedIn ? (
                    connection.label
                  ) : (
                    <a href="/login" className="underline">
                      Ingresa para sincronizar las alineaciones
                    </a>
                  )}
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
              <Users size={16} /> Plantel{' '}
              <span>
                {rosterLoading || rosterUnavailable ? '—' : eligible.length}
              </span>
            </button>
          </div>
          <SportsTabs
            sport={sport}
            starterCount={starterCount}
            onSportChange={(next) => {
              if (next !== sport) changeView(() => view.setSport(next))
            }}
          />
          <div className="grid min-w-0 grid-cols-[220px_minmax(420px,1fr)_205px] items-start gap-5 max-[1120px]:grid-cols-[200px_minmax(390px,1fr)] max-[1120px]:gap-4 max-[760px]:flex max-[760px]:flex-col max-[760px]:gap-3 min-[1500px]:grid-cols-[245px_minmax(500px,1fr)_220px] min-[1500px]:gap-6">
            <PlayerList
              config={config}
              eligible={eligible}
              loading={rosterLoading}
              unavailable={rosterUnavailable}
              onRetry={retryRoster}
              usedIds={usedIds}
              selectedId={profileId ?? undefined}
              mobileOpen={mobilePool}
              onClose={() => setMobilePool(false)}
              onEdit={() => {
                if (profile) startEditing()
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
                lineupActionsDisabled={lineupActionsDisabled}
                onModeChange={(next) => {
                  if (next !== mode) changeView(() => view.setMode(next))
                }}
                onFormationChange={(next) => {
                  if (next !== formation) changeView(() => view.setFormation(next))
                }}
                onRotate={board.rotate}
                onClear={() => {
                  if (
                    window.confirm(`¿Limpiar la alineación de ${config.name}?`)
                  )
                    board.clear()
                }}
              />
              {(!board.remote.data ||
                [401, 403].includes(board.remote.error?.status ?? 0)) &&
                board.remote.isError && (
                  <div className="mb-2">
                    <ErrorState
                      message={board.remote.error.message}
                      onRetry={() => void board.remote.refetch()}
                    />
                  </div>
                )}
              {board.saveError && (
                <div className="selection-prompt" role="status">
                  {board.saveError.message}
                </div>
              )}
              {staleDrop && (
                <div className="selection-prompt" role="status">
                  La alineación cambió durante el arrastre. Revisa la cancha y
                  vuelve a intentarlo.
                  <button
                    onClick={() => setStaleDrop(false)}
                    aria-label="Cerrar aviso"
                  >
                    <X size={13} />
                  </button>
                </div>
              )}
              {rosterUnavailable && (
                <div className="mb-2">
                  <ErrorState
                    message="No se pudo cargar el plantel."
                    onRetry={retryRoster}
                  />
                </div>
              )}
              {(selection.player || selection.slot) && (
                <div className="selection-prompt" role="status">
                  {selection.player
                    ? mode === 'free'
                      ? 'Jugador seleccionado. Toca un espacio libre de la cancha.'
                      : 'Jugador seleccionado. Elige otro jugador o una posición disponible'
                    : `Elige un jugador para ${positionNames[selection.slot ?? '']}.`}
                  <button
                    onClick={clearSelection}
                    aria-label="Cancelar selección"
                  >
                    <X size={13} />
                  </button>
                </div>
              )}
              {board.remote.isPending && <Skeleton className="mb-2 h-4 w-36" />}
              <TacticalBoard
                config={config}
                lineup={lineup}
                mode={mode}
                formation={formation}
                points={points}
                roster={roster}
                selectedId={selection.player?.id}
                courtRef={courtRef}
                pitchCardRef={pitchCardRef}
                cardBounds={cardBounds}
                onCourtSelect={(event) => {
                  if (
                    !selection.player ||
                    !(event.target instanceof Element) ||
                    event.target.closest('button')
                  )
                    return
                  placeOnCourt(
                    selection.player.id,
                    event.clientX,
                    event.clientY,
                  )
                }}
                onPlayerSelect={(player, slot) =>
                  clicks.single(() => selection.selectFieldPlayer(player, slot))
                }
                onPlayerDetail={openProfile}
                onSlotSelect={selection.selectSlot}
              />
              <PlayerBench
                benchPlayers={bench}
                lineupActionsDisabled={lineupActionsDisabled}
                loading={rosterLoading}
                sport={sport}
                onOpenRoster={() => setMobilePool(true)}
                onSelect={selectPlayer}
                onDetail={openProfile}
                onAssign={(id) => {
                  if (board.assignFirstOpen(id)) {
                    clearSelection()
                    closeProfile()
                  }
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
                    {board.remote.data &&
                      !board.saving &&
                      !board.saveError &&
                      !board.remote.error && <Check size={10} />}
                  </span>{' '}
                  {board.saving
                    ? 'Guardando…'
                    : board.saveError
                      ? 'Cambio sin guardar'
                      : board.remote.data && !board.remote.error
                        ? 'Alineación guardada'
                        : 'Alineación no disponible'}
                </span>
              </div>
            </section>
            <LineupSummary
              config={config}
              lineup={lineup}
              mode={mode}
              assignedCount={usedIds.size}
              connection={connection}
            />
          </div>
        </main>
        <footer className="app-footer">
          <span>
            {appName} <i>·</i> HECHO PARA JUGAR JUNTOS
          </span>
        </footer>
      </div>
      <DragOverlay>
        {activePlayer && <PlayerCard player={activePlayer} variant="pitch" />}
      </DragOverlay>
      {profile &&
        (editing ? (
          <div className="modal-backdrop" onClick={closeEditor}>
            <PlayerEditor
              key={profile.id}
              player={profile}
              disabledReason={
                profile.canEditProfile
                  ? undefined
                  : playerEditingDisabledMessage
              }
              isSaving={updatePlayer.isPending}
              isUploadingAvatar={uploadAvatar.isPending}
              avatarUpload={
                <PlayerAvatarUpload
                  player={profile}
                  busy={updatePlayer.isPending || uploadAvatar.isPending}
                  isUploading={uploadAvatar.isPending}
                  error={uploadAvatar.error?.message}
                  onReset={uploadAvatar.reset}
                  onUpload={(file) => saveAvatar(profile.id, file)}
                />
              }
              error={updatePlayer.error?.message}
              onCancel={closeEditor}
              onSave={(draft) => void savePlayer(profile.id, draft)}
            />
          </div>
        ) : (
          <PlayerDetailDialog
            config={config}
            selectedPlayer={profile}
            lineupActionsDisabled={lineupActionsDisabled}
            selectedPlayerPosition={playerSlot(lineup, profile.id)}
            mode={mode}
            selectedPlayerEligible={canPlay(profile, sport)}
            assignedCount={usedIds.size}
            onClose={closeProfile}
            onEdit={startEditing}
            onBench={() => {
              if (board.putOnBench(profile.id)) closeProfile()
            }}
            onAssign={() => {
              if (board.assignFirstOpen(profile.id)) {
                clearSelection()
                closeProfile()
              }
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
