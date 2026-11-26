"use client"

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, pointerWithin, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core"
import { Activity, Check, ChevronDown, Clipboard, Plus, RotateCw, Search, Settings2, Share2, Shield, SlidersHorizontal, Users, X } from "lucide-react"
import { players as seedPlayers, positionNames, sports, type Player, type SportKey } from "@/lib/team-data"

type Lineups = Record<SportKey, Record<string, string | null>>
type Modes = Record<SportKey, "tactical" | "free">
type Point = { x: number; y: number }
const initial: Lineups = {
  football: { POR: "player-4", LI: "player-8", DEF: "player-2", MI: "player-6", MC: "player-14", MD: "player-10", DC: "player-12" },
  basketball: { PG: "player-1", SG: "player-4", SF: "player-7", PF: "player-9", C: "player-2" },
  volleyball: { Z4: "player-3", Z3: "player-7", Z2: "player-2", Z5: "player-11", Z6: "player-4", Z1: "player-1" },
}
const formations: Record<string, string[][]> = { "2-3-1": [["POR"], ["LI", "DEF"], ["MI", "MC", "MD"], ["DC"]], "3-2-1": [["POR"], ["LI", "DEF", "MI"], ["MC", "MD"], ["DC"]], "2-2-2": [["POR"], ["LI", "DEF"], ["MI", "MC"], ["MD", "DC"]], "3-1-2": [["POR"], ["LI", "DEF", "MI"], ["MC"], ["MD", "DC"]] }
const courtPoints: Record<SportKey, Record<string, Point>> = {
  football: { POR: { x: 8, y: 50 }, LI: { x: 27, y: 34 }, DEF: { x: 27, y: 66 }, MI: { x: 51, y: 24 }, MC: { x: 51, y: 50 }, MD: { x: 51, y: 76 }, DC: { x: 80, y: 50 }, LD: { x: 31, y: 50 } },
  basketball: { PG: { x: 28, y: 28 }, SG: { x: 48, y: 22 }, SF: { x: 69, y: 34 }, PF: { x: 69, y: 68 }, C: { x: 48, y: 76 } },
  volleyball: { Z4: { x: 31, y: 30 }, Z3: { x: 50, y: 30 }, Z2: { x: 69, y: 30 }, Z5: { x: 31, y: 70 }, Z6: { x: 50, y: 70 }, Z1: { x: 69, y: 70 } },
}
const findPlayer = (pool: Player[], id?: string | null) => pool.find((player) => player.id === id)

function PlayerCard({ player, position, variant = "profile", onClick, onDoubleClick, showAssigned = false, selected = false }: { player: Player; position?: string; variant?: "profile" | "pitch" | "bench"; onClick?: () => void; onDoubleClick?: () => void; showAssigned?: boolean; selected?: boolean }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: variant === "profile" ? `profile:${player.id}` : player.id, data: { playerId: player.id }, disabled: variant === "profile" })
  const compact = variant === "bench"
  const style: CSSProperties = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : {}
  return <button ref={setNodeRef} {...attributes} {...listeners} disabled={variant === "profile"} aria-hidden={variant === "profile"} onClick={onClick} onDoubleClick={onDoubleClick} className={`player-card card-${variant}${isDragging ? " is-dragging" : ""}${selected ? " card-selected" : ""}`} style={style} aria-label={`${player.showNickname && player.nickname ? player.nickname : player.name}, número ${player.number}${position ? `, posición asignada ${positionNames[position] || position}` : ""}`}>
    <span className="card-wave" aria-hidden="true"/><span className="card-number">{player.number}</span>
    {player.avatar ? <img className="card-photo" src={player.avatar} alt="" draggable={false}/> : <span className="card-avatar-fallback" aria-hidden="true">{player.name.split(/\\s+/).map((part) => part[0]).slice(0, 2).join("")}</span>}
    {!compact && <span className="card-position">{showAssigned && position ? position : "TEAM"}</span>}
    <span className="card-name">{player.showNickname && player.nickname ? player.nickname : player.name}</span>
  </button>
}

function DropTarget({ id, children, className = "", style }: { id: string; children: React.ReactNode; className?: string; style?: CSSProperties }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return <div ref={setNodeRef} className={`${className}${isOver ? " is-over" : ""}`} style={style}>{children}</div>
}

function FieldArt({ sport }: { sport: SportKey }) {
  if (sport === "football") return <svg className="field-art" viewBox="0 0 700 420" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="grass" width="100" height="420" patternUnits="userSpaceOnUse"><rect width="50" height="420" fill="#1a3025"/><rect x="50" width="50" height="420" fill="#1d3629"/></pattern></defs><rect width="700" height="420" fill="url(#grass)"/><g fill="none" stroke="rgba(226,239,226,.48)" strokeWidth="2"><rect x="18" y="18" width="664" height="384"/><line x1="350" y1="18" x2="350" y2="402"/><circle cx="350" cy="210" r="67"/><circle cx="350" cy="210" r="3" fill="rgba(226,239,226,.6)"/><rect x="18" y="114" width="100" height="192"/><rect x="18" y="157" width="43" height="106"/><rect x="582" y="114" width="100" height="192"/><rect x="639" y="157" width="43" height="106"/><path d="M118 164 Q162 210 118 256 M582 164 Q538 210 582 256"/><rect x="-2" y="173" width="20" height="74"/><rect x="682" y="173" width="20" height="74"/></g></svg>
  if (sport === "basketball") return <svg className="field-art" viewBox="0 0 700 420" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="wood" width="110" height="420" patternUnits="userSpaceOnUse"><rect width="110" height="420" fill="#493927"/><path d="M0 80H110M0 160H110M0 240H110M0 320H110" stroke="#6c5037" strokeWidth="2" opacity=".5"/></pattern></defs><rect width="700" height="420" fill="url(#wood)"/><g fill="none" stroke="rgba(245,222,188,.65)" strokeWidth="2.5"><rect x="18" y="18" width="664" height="384"/><line x1="350" y1="18" x2="350" y2="402"/><circle cx="350" cy="210" r="60"/><path d="M18 93H165V327H18M18 130H103V290H18M165 92 A118 118 0 0 1 165 328"/><path d="M682 93H535V327H682M682 130H597V290H682M535 92 A118 118 0 0 0 535 328"/><circle cx="38" cy="210" r="22"/><circle cx="662" cy="210" r="22"/></g></svg>
  return <svg className="field-art" viewBox="0 0 700 420" preserveAspectRatio="none" aria-hidden="true"><rect width="700" height="420" fill="#243b35"/><path d="M0 0H350V420H0Z" fill="#29443b"/><g fill="none" stroke="rgba(230,242,230,.54)" strokeWidth="2"><rect x="18" y="18" width="664" height="384"/><line x1="350" y1="18" x2="350" y2="402"/><line x1="194" y1="18" x2="194" y2="402" strokeDasharray="5 5"/><line x1="18" y1="210" x2="682" y2="210" strokeDasharray="5 5"/><circle cx="350" cy="210" r="9"/></g></svg>
}

function Header({ onShare }: { onShare: () => void }) {
  return <header className="topbar"><a className="brand" href="#"><span className="brand-mark"><Shield size={17} fill="currentColor"/></span><span>team<span className="brand-accent">board</span></span><span className="brand-beta">DEMO</span></a><div className="team-meta"><span className="team-dot"/><div><strong>Los del Miércoles</strong><small>Alineación del equipo</small></div></div><div className="top-actions"><span className="sync-state"><i/> Guardado local</span><span className="local-demo-pill">COLABORACIÓN · DEMO LOCAL</span><button className="share-button" onClick={onShare}><Share2 size={15}/> Compartir</button></div></header>
}

export default function TeamBoard() {
  const [sport, setSport] = useState<SportKey>("football")
  const [lineups, setLineups] = useState<Lineups>(initial)
  const [roster, setRoster] = useState<Player[]>(seedPlayers)
  const [formation, setFormation] = useState("2-3-1")
  const [modes, setModes] = useState<Modes>({ football: "tactical", basketball: "tactical", volleyball: "tactical" })
  const [freePoints, setFreePoints] = useState<Record<SportKey, Record<string, Point>>>({ football: {}, basketball: {}, volleyball: {} })
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null)
  const [selectedForMove, setSelectedForMove] = useState<Player | null>(null)
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState("Disponibles")
  const [mobilePool, setMobilePool] = useState(false)
  const [shareMessage, setShareMessage] = useState(false)
  const [hydrated, setHydrated] = useState(false)
  const [activeId, setActiveId] = useState<string | null>(null)
  const courtRef = useRef<HTMLDivElement>(null)
  const clickTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const runSingleClick = (action: () => void) => { if (clickTimer.current) clearTimeout(clickTimer.current); clickTimer.current = setTimeout(action, 220) }
  const runDoubleClick = (action: () => void) => { if (clickTimer.current) clearTimeout(clickTimer.current); clickTimer.current = null; action() }
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 5 } }), useSensor(KeyboardSensor))
  const config = sports.find((item) => item.key === sport)!
  const lineup = lineups[sport]
  const assignedIds = Object.values(lineup).filter((id): id is string => Boolean(id))
  const usedIds = new Set(assignedIds)
  const eligible = roster.filter((player) => player.sports.includes(sport) && (sport !== "football" || player.gender === "male"))
  const benchPlayers = eligible.filter((player) => !usedIds.has(player.id))
  const filteredPlayers = useMemo(() => eligible.filter((player) => `${player.name} ${player.nickname} ${player.number}`.toLowerCase().includes(query.toLowerCase()) && (filter === "Todos" || filter === "Disponibles" && !usedIds.has(player.id) || filter === "Titulares" && usedIds.has(player.id))), [query, filter, roster, sport, lineups])
  const activePlayer = findPlayer(roster, activeId)
  const selectedPlayerPosition = selectedPlayer ? Object.keys(lineup).find((position) => lineup[position] === selectedPlayer.id) : undefined
  const selectedPlayerEligible = selectedPlayer?.sports.includes(sport) && (sport !== "football" || selectedPlayer.gender === "male")

  useEffect(() => {
    try {
      const saved = localStorage.getItem("teamboard-lineups-v2") || localStorage.getItem("teamboard-lineups-v1")
      if (saved) {
        const parsed = JSON.parse(saved)
        const savedRoster: Player[] = parsed.roster || seedPlayers
        setRoster(savedRoster)
        const savedLineups = parsed.lineups || parsed
        if (savedLineups.football && savedLineups.basketball && savedLineups.volleyball) {
          const clean = { ...initial, ...savedLineups } as Lineups
          for (const item of sports) {
            const seen = new Set<string>()
            let count = 0
            clean[item.key] = Object.fromEntries(Object.entries(clean[item.key] || {}).map(([position, id]) => {
              const player = findPlayer(savedRoster, id)
              const allowed = player && player.sports?.includes(item.key) && (item.key !== "football" || player.gender === "male") && !seen.has(player.id) && count < item.max
              if (allowed) { seen.add(player.id); count += 1 }
              return [position, allowed ? player.id : null]
            }))
          }
          setLineups(clean)
        }
        if (parsed.formations) setFormation(parsed.formations.football || "2-3-1")
        if (parsed.modes) setModes((current) => ({ ...current, ...parsed.modes }))
        if (parsed.freePoints) setFreePoints((current) => ({ ...current, ...parsed.freePoints }))
      }
    } catch { /* Ignore malformed local demo data. */ }
    setHydrated(true)
  }, [])
  useEffect(() => { if (hydrated) localStorage.setItem("teamboard-lineups-v2", JSON.stringify({ lineups, roster, formations: { football: formation }, modes, freePoints })) }, [lineups, roster, formation, modes, freePoints, hydrated])
  useEffect(() => {
    const cancelSelection = (event: KeyboardEvent) => { if (event.key === "Escape") { setSelectedForMove(null); setSelectedSlot(null); setSelectedPlayer(null); setEditing(false); setMobilePool(false) } }
    const clearOutsideSelection = (event: PointerEvent) => { if (event.target instanceof Element && !event.target.closest(".court-stage, .player-sidebar, .bench-section, .mobile-drawer")) { setSelectedForMove(null); setSelectedSlot(null) } }
    window.addEventListener("keydown", cancelSelection)
    window.addEventListener("pointerdown", clearOutsideSelection)
    return () => { window.removeEventListener("keydown", cancelSelection); window.removeEventListener("pointerdown", clearOutsideSelection) }
  }, [])

  const assign = (position: string, playerId: string) => {
    const player = findPlayer(roster, playerId)
    if (!player || !player.sports.includes(sport) || (sport === "football" && player.gender !== "male") || !config.positions.includes(position)) return
    setLineups((current) => {
      const next = { ...current[sport] }
      const existing = Object.keys(next).find((key) => next[key] === playerId)
      const displaced = next[position]
      if (existing && existing !== position) next[existing] = displaced || null
      next[position] = playerId
      return { ...current, [sport]: next }
    })
    setSelectedPlayer(null)
    setSelectedForMove(null)
    setSelectedSlot(null)
  }
  const putOnBench = (playerId: string) => setLineups((current) => ({ ...current, [sport]: Object.fromEntries(Object.entries(current[sport]).map(([position, id]) => [position, id === playerId ? null : id])) }))
  const onDragEnd = ({ active, over, activatorEvent, delta }: DragEndEvent) => {
    setActiveId(null)
    if (!over) return
    const playerId = String(active.id)
    const target = String(over.id)
    if (target.startsWith("slot:")) {
      const position = target.slice(5)
      if (config.positions.includes(position)) assign(position, playerId)
      return
    }
    if (target === "bench") { putOnBench(playerId); return }
    if (target === "court" && modes[sport] === "free" && courtRef.current) {
      const rect = courtRef.current.getBoundingClientRect()
      const source = active.rect.current.translated
      if (source) {
        const halfWidth = (source.width / rect.width) * 50
        const halfHeight = (source.height / rect.height) * 50
        const x = Math.max(halfWidth, Math.min(100 - halfWidth, ((source.left + source.width / 2 - rect.left) / rect.width) * 100))
        const y = Math.max(halfHeight, Math.min(100 - halfHeight, ((source.top + source.height / 2 - rect.top) / rect.height) * 100))
        const existing = Object.keys(lineup).find((position) => lineup[position] === playerId)
        const occupant = Object.entries(lineup).find(([position, occupantId]) => {
          if (!occupantId || occupantId === playerId) return false
          const point = freePoints[sport][occupantId] || courtPoints[sport][position]
          return Math.abs(point.x - x) <= halfWidth + 7 && Math.abs(point.y - y) <= halfHeight + 9
        })
        const placement = { x, y }
        if (occupant) {
          const [occupiedSlot, occupantId] = occupant
          if (!occupantId) return
          if (existing) {
            const previousPoint = freePoints[sport][playerId] || courtPoints[sport][existing]
            setLineups((current) => ({ ...current, [sport]: { ...current[sport], [existing]: occupantId, [occupiedSlot]: playerId } }))
            setFreePoints((current) => ({ ...current, [sport]: { ...current[sport], [playerId]: placement, [occupantId]: previousPoint } }))
          } else {
            setLineups((current) => ({ ...current, [sport]: { ...current[sport], [occupiedSlot]: playerId } }))
            setFreePoints((current) => ({ ...current, [sport]: { ...current[sport], [playerId]: placement } }))
          }
        } else if (existing) setFreePoints((current) => ({ ...current, [sport]: { ...current[sport], [playerId]: placement } }))
        else {
          const open = config.positions.find((position) => !lineup[position])
          if (open) { assign(open, playerId); setFreePoints((current) => ({ ...current, [sport]: { ...current[sport], [playerId]: placement } })) }
        }
      }
    }
  }
  const selectRosterPlayer = (player: Player) => {
    if (selectedForMove?.id === player.id) { setSelectedForMove(null); return }
    if (selectedSlot) { assign(selectedSlot, player.id); return }
    if (selectedForMove) {
      const target = Object.keys(lineup).find((position) => lineup[position] === player.id)
      const source = Object.keys(lineup).find((position) => lineup[position] === selectedForMove.id)
      if (target && source) assign(target, selectedForMove.id)
      else if (source && !target) {
        setLineups((current) => ({ ...current, [sport]: { ...current[sport], [source]: player.id } }))
        setSelectedForMove(null)
      } else setSelectedForMove(player)
      return
    }
    setSelectedForMove(player)
  }
  const selectFieldPlayer = (player: Player, position: string) => {
    if (selectedForMove?.id === player.id) { setSelectedForMove(null); return }
    if (selectedForMove) assign(position, selectedForMove.id)
    else setSelectedForMove(player)
  }
  const selectEmptySlot = (position: string) => {
    if (selectedForMove) assign(position, selectedForMove.id)
    else if (selectedSlot) setSelectedSlot(null)
    else setSelectedSlot(position)
  }
  const clearLineup = () => { if (window.confirm(`¿Limpiar la alineación de ${config.name}?`)) setLineups((current) => ({ ...current, [sport]: Object.fromEntries(config.positions.map((position) => [position, null])) })) }
  const rotate = () => setLineups((current) => { const next = { ...current.volleyball }; const order = ["Z4", "Z3", "Z2", "Z1", "Z6", "Z5"]; const values = order.map((position) => next[position]); order.forEach((position, index) => { next[position] = values[(index + values.length - 1) % values.length] }); return { ...current, volleyball: next } })
  const share = async () => { try { await navigator.clipboard.writeText(window.location.href) } catch { /* The link remains available in the browser address bar. */ } setShareMessage(true); window.setTimeout(() => setShareMessage(false), 2200) }
  const savePlayer = (updated: Player) => {
    setRoster((current) => current.map((player) => player.id === updated.id ? updated : player))
    setLineups((current) => {
      const next = { ...current }
      for (const item of sports) {
        if (!updated.sports.includes(item.key) || (item.key === "football" && updated.gender !== "male")) {
          next[item.key] = Object.fromEntries(Object.entries(current[item.key]).map(([position, id]) => [position, id === updated.id ? null : id]))
        }
      }
      return next
    })
    setSelectedPlayer(updated)
    setSelectedForMove(null)
    setSelectedSlot(null)
    setEditing(false)
  }

  return <DndContext id="teamboard" sensors={sensors} collisionDetection={(args) => { const hits = pointerWithin(args); if (modes[sport] === "free" && hits.some((hit) => hit.id === "court")) return hits.filter((hit) => hit.id === "court"); return closestCenter(args) }} onDragStart={({ active }) => setActiveId(String(active.id))} onDragEnd={onDragEnd} onDragCancel={() => setActiveId(null)}>
    <div className="app-shell"><Header onShare={share}/><main className="workspace">
      <div className="page-intro"><div><div className="eyebrow"><span>ESPACIO DEL EQUIPO</span><span className="eyebrow-line"/><span className="demo-label"><span/> DEMO EN VIVO</span></div><h1>El equipo, <em>en juego.</em></h1><p>Arma la alineación. El plan lo hacemos juntos.</p></div><button className="mobile-pool-toggle" onClick={() => setMobilePool(true)}><Users size={16}/> Plantel <span>{eligible.length}</span></button></div>
      <nav className="sport-tabs" aria-label="Seleccionar deporte">{sports.map((item) => { const count = Object.values(lineups[item.key]).filter(Boolean).length; return <button key={item.key} className={`sport-tab ${sport === item.key ? "active" : ""}`} onClick={() => { setSport(item.key); setSelectedPlayer(null); setSelectedForMove(null); setSelectedSlot(null) }}><span className="sport-icon">{item.icon}</span><span className="sport-name">{item.name}</span><span className="sport-count">{count}<i>/</i>{item.max}</span><span className="tab-meter"><i style={{ width: `${count / item.max * 100}%` }}/></span></button> })}</nav>
      <div className="main-grid"><aside className="player-sidebar"><div className="panel-heading"><div><span className="section-kicker">PLANTEL · {config.short}</span><h2>Jugadores <span>{eligible.length}</span></h2></div><button className="subtle-icon" aria-label="Editar jugador seleccionado" onClick={() => selectedPlayer && setEditing(true)}><Settings2 size={16}/></button></div><label className="search-box"><Search size={15}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar jugador..."/></label><div className="filter-row">{["Disponibles", "Titulares", "Todos"].map((item) => <button key={item} className={filter === item ? "filter-active" : ""} onClick={() => setFilter(item)}>{item}</button>)}</div><div className="roster-list">{filteredPlayers.map((player) => <button key={player.id} className={`roster-player ${usedIds.has(player.id) ? "roster-assigned" : ""} ${selectedPlayer?.id === player.id ? "roster-selected" : ""}`} onClick={() => runSingleClick(() => selectRosterPlayer(player))} onDoubleClick={() => runDoubleClick(() => setSelectedPlayer(player))}><span className="roster-avatar">{player.avatar && <img src={player.avatar} alt=""/>}{usedIds.has(player.id) && <i><Check size={9}/></i>}</span><span className="roster-info"><strong>{player.name}</strong><small>{player.preferred[sport] ? `${player.preferred[sport]} · ` : "Sin posición · "}#{player.number}</small></span>{usedIds.has(player.id) ? <span className="roster-tag">EN CANCHA</span> : <span className="roster-add"><Plus size={14}/></span>}</button>)}</div><div className="sidebar-foot"><span className="online-pulse"/> {eligible.length} elegibles para {config.name}</div></aside>
      <section className="tactics-area"><div className="board-heading"><div><div className="section-kicker">TABLERO TÁCTICO <span className="live-dot"/></div><h2>{config.name} <span className="board-separator">/</span> <span className="board-subtitle">{modes[sport] === "free" ? "Modo libre" : sport === "football" ? `Formación ${formation}` : sport === "basketball" ? "Media cancha" : "Rotación inicial"}</span></h2></div><div className="board-actions"><div className="mode-toggle" role="group" aria-label="Modo de alineación"><button className={modes[sport] === "tactical" ? "selected" : ""} onClick={() => setModes((current) => ({ ...current, [sport]: "tactical" }))}>Táctico</button><button className={modes[sport] === "free" ? "selected" : ""} onClick={() => setModes((current) => ({ ...current, [sport]: "free" }))}>Libre</button></div>{sport === "football" && modes.football === "tactical" && <label className="formation-select"><span>{formation}</span><ChevronDown size={13}/><select aria-label="Formación" value={formation} onChange={(event) => setFormation(event.target.value)}>{Object.keys(formations).map((item) => <option key={item}>{item}</option>)}</select></label>}{sport === "volleyball" && <button className="tool-button" onClick={rotate}><RotateCw size={14}/> Rotar</button>}<button className="tool-button clear-button" onClick={clearLineup}><X size={14}/> Limpiar</button><button className="icon-button board-settings" aria-label="Opciones del tablero"><SlidersHorizontal size={16}/></button></div></div>{(selectedForMove || selectedSlot) && <div className="selection-prompt" role="status">{selectedForMove ? "Jugador seleccionado. Elige otro jugador o una posición disponible" : `Elige un jugador para ${positionNames[selectedSlot || ""]}.`}<button onClick={() => { setSelectedForMove(null); setSelectedSlot(null) }} aria-label="Cancelar selección"><X size={13}/></button></div>}
        <div className="court-wrap"><DropTarget id="court" className={`court-stage court-${sport}`}><div ref={courtRef} className="court-inner"><FieldArt sport={sport}/><span className="court-label">{sport === "volleyball" ? "NUESTRO LADO" : "TEAMBOARD · LOCAL"}</span>{sport === "football" && modes.football === "tactical" ? <div className="football-formation" key={formation}>{formations[formation].map((row, rowIndex) => <div className={`football-row row-${rowIndex}`} key={`${formation}-${rowIndex}`}>{row.map((position, index) => { const player = findPlayer(roster, lineup[position]); const top = row.length === 1 ? 50 : row.length === 2 ? 34 + index * 32 : 20 + index * 30; const left = [8, 28, 54, 80][rowIndex] ?? 50; return <DropTarget key={position} id={`slot:${position}`} className="field-player" style={{ left: `${left}%`, top: `${top}%` }}>{player ? <PlayerCard player={player} position={position} variant="pitch" showAssigned selected={selectedForMove?.id === player.id} onClick={() => runSingleClick(() => selectFieldPlayer(player, position))} onDoubleClick={() => runDoubleClick(() => setSelectedPlayer(player))}/> : <button type="button" className="empty-slot" onClick={() => selectEmptySlot(position)}><span className="empty-plus"><Plus size={14}/></span><span>{position}</span></button>}</DropTarget> })}</div>)}</div> : <div className="sport-formation">{config.positions.map((position) => { const player = findPlayer(roster, lineup[position]); const tacticalPoint = courtPoints[sport][position]; const point = modes[sport] === "free" ? freePoints[sport][player?.id || ""] || tacticalPoint : tacticalPoint; return <DropTarget key={position} id={`slot:${position}`} className="field-player" style={{ left: `${point.x}%`, top: `${point.y}%` }}>{player ? <PlayerCard player={player} position={position} variant="pitch" showAssigned selected={selectedForMove?.id === player.id} onClick={() => runSingleClick(() => selectFieldPlayer(player, position))} onDoubleClick={() => runDoubleClick(() => setSelectedPlayer(player))}/> : <button type="button" className="empty-slot" onClick={() => selectEmptySlot(position)}><span className="empty-plus"><Plus size={14}/></span><span>{position}</span></button>}</DropTarget> })}</div>}<span className="court-direction">ATAQUE <span>→</span></span></div></DropTarget><div className="court-legend"><span><i className="legend-starter"/> Titular</span><span><i className="legend-empty"/> Posición libre</span><span className="drag-note">Arrastra, toca para seleccionar e intercambiar</span></div></div>
        <section className="bench-section"><div className="bench-header"><div><span className="section-kicker">A LA ESPERA</span><h3>Banquillo <span>{benchPlayers.length}</span></h3></div><button className="bench-link" onClick={() => setMobilePool(true)}>Ver plantel <ChevronDown size={13}/></button></div><DropTarget id="bench" className="bench-list">{benchPlayers.slice(0, 8).map((player) => <div className="bench-player" key={player.id}><PlayerCard player={player} variant="bench" onClick={() => runSingleClick(() => selectRosterPlayer(player))} onDoubleClick={() => runDoubleClick(() => setSelectedPlayer(player))}/><div className="bench-meta"><strong>{player.showNickname ? player.nickname : player.name}</strong><span>#{player.number} · {player.preferred[sport] ? positionNames[player.preferred[sport]] : "Sin posición"}</span></div><button className="bench-quick-add" aria-label={`Asignar ${player.nickname}`} onClick={() => { const open = config.positions.find((position) => !lineup[position]); if (open) assign(open, player.id) }}><Plus size={13}/></button></div>)}</DropTarget>{benchPlayers.length > 8 && <div className="bench-overflow">+ {benchPlayers.length - 8} más en el plantel</div>}</section>
        <div className="board-footer"><span><Activity size={14}/> <strong>{assignedIds.length}/{config.max}</strong> titulares</span><span className="footer-divider"/><span>{benchPlayers.length} disponibles</span><span className="footer-right"><span className="sync-check"><Check size={10}/></span> Guardado en este dispositivo</span></div>
      </section><aside className="right-sidebar"><section className="side-card"><div className="side-card-title"><span className="section-kicker">COLABORACIÓN</span><span className="connection-state"><i/> DEMO</span></div><div className="simulated-note">Los indicadores de presencia son demostrativos. Los cambios de alineación se guardan localmente.</div></section><section className="side-card lineup-summary"><div className="side-card-title"><span className="section-kicker">RESUMEN · {config.name}</span></div><div className="summary-progress"><div className="progress-ring"><span>{assignedIds.length}<small>/{config.max}</small></span></div><div><strong>{assignedIds.length === config.max ? "Equipo completo" : `${config.max - assignedIds.length} por asignar`}</strong><small>Máximo {config.max} titulares</small></div></div>{modes[sport] === "tactical" ? <div className="summary-positions">{config.positions.map((position) => <div key={position} className={lineup[position] ? "position-done" : ""}><span>{lineup[position] ? <Check size={11}/> : <Plus size={11}/>}</span>{positionNames[position]}</div>)}</div> : <div className="simulated-note">Modo libre · {assignedIds.length} jugadores ubicados en la cancha</div>}</section></aside></div>
    </main><footer className="app-footer"><span>TEAMBOARD <i>·</i> HECHO PARA JUGAR JUNTOS</span><span>Datos guardados localmente</span></footer></div>
    <DragOverlay>{activePlayer ? <div className="player-card card-pitch" aria-hidden="true"><span className="card-wave"/><span className="card-number">{activePlayer.number}</span>{activePlayer.avatar && <img className="card-photo" src={activePlayer.avatar} alt=""/>}<span className="card-name">{activePlayer.showNickname ? activePlayer.nickname : activePlayer.name}</span><span className="card-position">TEAM</span></div> : null}</DragOverlay>
    {selectedPlayer && !editing && <div className="modal-backdrop" onClick={() => setSelectedPlayer(null)}><section className="player-dialog" role="dialog" aria-modal="true" aria-labelledby="player-dialog-title" onClick={(event) => event.stopPropagation()}><button className="dialog-close" onClick={() => setSelectedPlayer(null)} aria-label="Cerrar"><X size={18}/></button><div className="dialog-player"><PlayerCard player={selectedPlayer} variant="profile"/><div><span className="section-kicker">PERFIL DEL JUGADOR</span><h2 id="player-dialog-title">{selectedPlayer.name}</h2><p>#{selectedPlayer.number} · {selectedPlayer.nickname || "Sin apodo"}</p><p>{selectedPlayer.sports.map((key) => sports.find((item) => item.key === key)?.name).filter(Boolean).join(" · ") || "Sin deportes asignados"}</p></div></div><div className="dialog-positions"><span className="section-kicker">POSICIONES PREFERIDAS · {config.name}</span><div><span>Preferida</span><strong>{selectedPlayer.preferred[sport] ? `${selectedPlayer.preferred[sport]} · ${positionNames[selectedPlayer.preferred[sport] || ""]}` : "Sin preferencia"}</strong></div><div><span>Asignación actual</span><strong>{selectedPlayerPosition ? positionNames[selectedPlayerPosition] || selectedPlayerPosition : "Disponible"}</strong></div><div><span>Estado</span><strong>{!selectedPlayerEligible ? "No participa en este deporte" : selectedPlayerPosition ? "Titular" : "Disponible"}</strong></div></div><div className="dialog-actions"><button className="dialog-secondary" onClick={() => setEditing(true)}>Editar perfil</button>{selectedPlayerPosition ? <button className="dialog-primary" onClick={() => { putOnBench(selectedPlayer.id); setSelectedPlayer(null) }}>Enviar al banquillo</button> : selectedPlayerEligible && assignedIds.length < config.max ? <button className="dialog-primary" onClick={() => { const open = config.positions.find((position) => !lineup[position]); if (open) assign(open, selectedPlayer.id); setSelectedPlayer(null) }}>Asignar a la cancha <Plus size={15}/></button> : null}</div></section></div>}
    {selectedPlayer && editing && <div className="modal-backdrop" onClick={() => setEditing(false)}><PlayerEditor player={selectedPlayer} onCancel={() => setEditing(false)} onSave={savePlayer}/></div>}
    {mobilePool && <div className="mobile-drawer-backdrop" onClick={() => setMobilePool(false)}><section className="mobile-drawer" onClick={(event) => event.stopPropagation()}><div className="drawer-handle"/><div className="drawer-head"><div><span className="section-kicker">PLANTEL · {config.name}</span><h2>Jugadores <span>{eligible.length}</span></h2></div><button className="icon-button" onClick={() => setMobilePool(false)} aria-label="Cerrar"><X size={18}/></button></div><label className="search-box"><Search size={15}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar jugador..."/></label>{filteredPlayers.map((player) => <button key={player.id} className="roster-player" onClick={() => { selectRosterPlayer(player); setMobilePool(false) }} onDoubleClick={() => setSelectedPlayer(player)}><span className="roster-avatar">{player.avatar && <img src={player.avatar} alt=""/>}</span><span className="roster-info"><strong>{player.name}</strong><small>{player.preferred[sport] || "Sin posición"} · #{player.number}</small></span>{usedIds.has(player.id) ? <span className="roster-tag">EN CANCHA</span> : <Plus size={16}/>}</button>)}</section></div>}
    {shareMessage && <div className="toast"><Clipboard size={14}/> Enlace copiado al portapapeles</div>}
  </DndContext>
}

function PlayerEditor({ player, onCancel, onSave }: { player: Player; onCancel: () => void; onSave: (player: Player) => void }) {
  const [draft, setDraft] = useState<Player>(player)
  const patch = (updates: Partial<Player>) => setDraft((current) => ({ ...current, ...updates }))
  return <form className="player-dialog editor-dialog" role="dialog" aria-modal="true" aria-labelledby="editor-title" onClick={(event) => event.stopPropagation()} onSubmit={(event) => { event.preventDefault(); onSave(draft) }}><button type="button" className="dialog-close" onClick={onCancel} aria-label="Cerrar"><X size={18}/></button><span className="section-kicker">PERFIL EDITABLE</span><h2 id="editor-title">Editar jugador</h2><label>Nombre real<input required value={draft.name} onChange={(event) => patch({ name: event.target.value })}/></label><label>Apodo opcional<input value={draft.nickname} onChange={(event) => patch({ nickname: event.target.value })}/></label><div className="editor-two"><label>Número<input type="number" min="0" max="99" value={draft.number} onChange={(event) => patch({ number: Number(event.target.value) })}/></label><label>Género<select value={draft.gender} onChange={(event) => patch({ gender: event.target.value as Player["gender"] })}><option value="female">Femenino</option><option value="male">Masculino</option><option value="other">Otro</option></select></label></div><label>Fotografía (URL)<input type="url" placeholder="https://..." value={draft.avatar} onChange={(event) => patch({ avatar: event.target.value })}/></label><fieldset><legend>Mostrar en la tarjeta</legend><label className="inline-choice"><input type="radio" name="displayName" checked={draft.showNickname} onChange={() => patch({ showNickname: true })}/> Apodo</label><label className="inline-choice"><input type="radio" name="displayName" checked={!draft.showNickname} onChange={() => patch({ showNickname: false })}/> Nombre real</label></fieldset><fieldset><legend>Deportes y posiciones preferidas</legend>{sports.map((item) => <div className="sport-edit-row" key={item.key}><label className="inline-choice"><input type="checkbox" checked={draft.sports.includes(item.key)} onChange={(event) => patch({ sports: event.target.checked ? [...draft.sports, item.key] : draft.sports.filter((key) => key !== item.key), preferred: event.target.checked ? draft.preferred : { ...draft.preferred, [item.key]: undefined } })}/>{item.name}</label><select aria-label={`Posición preferida en ${item.name}`} disabled={!draft.sports.includes(item.key)} value={draft.preferred[item.key] || ""} onChange={(event) => patch({ preferred: { ...draft.preferred, [item.key]: event.target.value || undefined } })}><option value="">Sin preferencia</option>{item.positions.map((position) => <option key={position} value={position}>{positionNames[position]}</option>)}</select></div>)}</fieldset><div className="dialog-actions"><button type="button" className="dialog-secondary" onClick={onCancel}>Cancelar</button><button type="submit" className="dialog-primary">Guardar perfil</button></div></form>
}
