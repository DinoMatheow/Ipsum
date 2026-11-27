import type { SportKey } from '@/modules/lineups/types/lineup'

export type Player = {
  id: string
  name: string
  nickname: string
  number: number
  avatar: string
  description: string
  sports: SportKey[]
  preferred: Partial<Record<SportKey, string>>
  showNickname: boolean
}


export type UpdatePlayer = Pick<
  Player,
  | 'nickname'
  | 'description'
  | 'preferred'
  | 'showNickname'
>