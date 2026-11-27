import type { SportKey } from '@/modules/lineups/types/lineup'

export type PlayerResponse = {
  id: string
  name: string
  nickname: string | null
  number: number
  avatar_path: string | null
  description: string | null
  sports: SportKey[]
  preferred_positions: Partial<Record<SportKey, string>>
  show_nickname: boolean
}