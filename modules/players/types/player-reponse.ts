import type { SportKey } from '@/modules/lineups/types/lineup'

export type PlayerResponse = {
  id: string
  name: string
  nickname: string | null
  number: number
  avatar_path: string | null
  avatar_url?: string | null
  has_private_avatar?: boolean
  can_upload_avatar?: boolean
  can_edit_profile?: boolean
  description: string | null
  sports: SportKey[]
  preferred_positions: Partial<Record<SportKey, string>> | null
  show_nickname: boolean
}
