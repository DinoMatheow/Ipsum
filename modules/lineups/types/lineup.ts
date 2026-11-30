export type SportKey = 'football' | 'basketball' | 'volleyball'
export type LineupMode = 'tactical' | 'free'
export type Point = { x: number; y: number }
export type CardBounds = { halfWidth: number; halfHeight: number }
export type TacticalSlot = { id: string; point: Point }
export type PlayerPlacement = {
  playerId: string
  slotId?: string
  role?: string
} & Point
export type Lineup = Record<string, string | null>
export type Lineups = Record<SportKey, Lineup>
export type SportConfig = {
  key: SportKey
  name: string
  short: string
  icon: string
  max: number
  positions: string[]
  positionNames: Record<string, string>
  points: Record<string, Point>
}

export type LineupDraft = {
  mode: LineupMode
  formation: string | null
  lineup: Lineup
  points: Record<string, Point>
}

export type SavedLineup = LineupDraft & {
  sport: SportKey
  version: number
  updatedAt: string
}

export type LineupSnapshot = {
  lineups: Record<SportKey, SavedLineup>
  canWrite: boolean
}
