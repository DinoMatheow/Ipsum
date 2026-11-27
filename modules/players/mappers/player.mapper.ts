import type { Player } from '../types/player'
import { PlayerResponse } from '../types/player-reponse'

export function mapPlayer(data: PlayerResponse): Player {
  return {
    id: data.id,
    name: data.name,
    nickname: data.nickname ?? '',
    number: data.number,
    avatar: data.avatar_path ?? '',
    description: data.description ?? '',
    sports: data.sports,
    preferred: data.preferred_positions,
    showNickname: data.show_nickname,
  }
}