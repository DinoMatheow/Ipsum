import type { SportKey } from '@/modules/lineups/types/lineup'
export type Gender = 'male' | 'female' | 'other'
export type Player = {
  id: string
  name: string
  nickname: string
  number: number
  avatar: string
  gender: Gender
  sports: SportKey[]
  preferred: Partial<Record<SportKey, string>>
  showNickname: boolean
}
