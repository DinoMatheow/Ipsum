import { ErrorState } from '@/components/shared/error-state'
import type { SportConfig } from '@/modules/lineups/types/lineup'
import { Settings2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Player } from '../types/player'
import { playerFilters, PlayerFilters, type PlayerFilter } from './player-filters'
import { PlayerListSkeleton } from './player-list-skeleton'
import { PlayerListItem } from './player-list-item'

type PlayerListProps = {
  config: SportConfig
  eligible: Player[]
  loading: boolean
  unavailable: boolean
  usedIds: ReadonlySet<string>
  selectedId?: string
  mobileOpen: boolean
  onClose: () => void
  onRetry: () => void
  onEdit: () => void
  onSelect: (player: Player) => void
  onSelectMobile: (player: Player) => void
  onDetail: (player: Player) => void
}

export function PlayerList({
  config,
  eligible,
  loading,
  unavailable,
  usedIds,
  selectedId,
  mobileOpen,
  onClose,
  onRetry,
  onEdit,
  onSelect,
  onSelectMobile,
  onDetail,
}: PlayerListProps) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<PlayerFilter | null>(null)
  useEffect(() => {
    let saved: string | null = null
    try {
      saved = localStorage.getItem('ipsum:players-filter')
    } catch {
      // Storage is optional.
    }
    setFilter(playerFilters.find((item) => item === saved) ?? 'Disponibles')
  }, [])
  useEffect(() => {
    if (!filter) return
    try {
      localStorage.setItem('ipsum:players-filter', filter)
    } catch {
      // Storage is optional.
    }
  }, [filter])
  const activeFilter = filter ?? 'Disponibles'
  const players = eligible.filter((player) => {
    const matches = `${player.name} ${player.nickname} ${player.number}`
      .toLowerCase()
      .includes(query.toLowerCase())
    return (
      matches &&
      (activeFilter === 'Todos' ||
        usedIds.has(player.id) === (activeFilter === 'Titulares'))
    )
  })
  const filters = { query, onQuery: setQuery, filter: activeFilter, onFilter: setFilter }
  function renderPlayers(mobile: boolean) {
    if (loading) return <PlayerListSkeleton mobile={mobile} />
    if (unavailable) {
      return mobile ? (
        <ErrorState message="No se pudo cargar el plantel." onRetry={onRetry} />
      ) : null
    }
    if (players.length === 0) {
      return (
        <p
          className="px-2 py-3 text-[11px] text-muted-foreground"
          role="status"
        >
          {eligible.length === 0
            ? `No hay jugadores elegibles para ${config.name}.`
            : 'No hay jugadores que coincidan con los filtros.'}
        </p>
      )
    }

    return players.map((player) => (
      <PlayerListItem
        key={player.id}
        player={player}
        sport={config.key}
        assigned={usedIds.has(player.id)}
        selected={!mobile && selectedId === player.id}
        mobile={mobile}
        onSelect={() => (mobile ? onSelectMobile(player) : onSelect(player))}
        onDetail={() => onDetail(player)}
      />
    ))
  }

  return (
    <>
      <aside
        data-selection-area
        className="min-w-0 overflow-hidden rounded-lg border border-[#343039] bg-card max-[760px]:hidden"
      >
        <div className="panel-heading">
          <div>
            <span className="section-kicker">PLANTEL · {config.short}</span>
            <h2>
              Jugadores{' '}
              <span>{loading || unavailable ? '—' : eligible.length}</span>
            </h2>
          </div>
          <button
            className="subtle-icon"
            aria-label="Editar jugador seleccionado"
            onClick={onEdit}
          >
            <Settings2 size={16} />
          </button>
        </div>
        <PlayerFilters {...filters} />
        <div className="max-h-[390px] [scrollbar-width:thin] [scrollbar-color:#66525d_transparent] overflow-y-auto px-[7px] pt-1 pb-[5px]">
          {renderPlayers(false)}
        </div>
        <div className="border-t border-[#343039] px-3 py-2.5 text-[9px] text-[#c7c1c9]">
          <span className="mr-1 inline-block size-1.5 rounded-full bg-primary" />{' '}
          {loading || unavailable
            ? config.name
            : `${eligible.length} elegibles para ${config.name}`}
        </div>
      </aside>
      {mobileOpen && (
        <div className="mobile-drawer-backdrop" onClick={onClose}>
          <section
            data-selection-area
            className="mobile-drawer"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="drawer-handle" />
            <div className="drawer-head">
              <div>
                <span className="section-kicker">PLANTEL · {config.name}</span>
                <h2>
                  Jugadores{' '}
                  <span>{loading || unavailable ? '—' : eligible.length}</span>
                </h2>
              </div>
              <button
                className="icon-button"
                onClick={onClose}
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>
            <PlayerFilters {...filters} mobile />
            {renderPlayers(true)}
          </section>
        </div>
      )}
    </>
  )
}
