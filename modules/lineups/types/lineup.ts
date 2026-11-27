export type SportKey = 'football' | 'basketball' | 'volleyball'
export type LineupMode = 'tactical' | 'free'
export type Point = { x: number; y: number }
export type TacticalSlot = { id: string; point: Point }
export type PlayerPlacement = {
  playerId: string
  slotId?: string
  role?: string
} & Point
export type Lineup = Record<string, string | null>
export type Lineups = Record<SportKey, Lineup>
export type Modes = Record<SportKey, LineupMode>
export type FreePoints = Record<SportKey, Record<string, Point>>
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
