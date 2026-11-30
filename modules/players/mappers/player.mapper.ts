import type { Player } from '../types/player'
import type { PlayerResponse } from '../types/player-reponse'

export function mapPlayer(data: PlayerResponse): Player {
  return {
    id: data.id,
    name: data.name,
    nickname: data.nickname ?? '',
    number: data.number,
    avatar: data.avatar_url ?? '',
    hasPrivateAvatar: data.has_private_avatar ?? false,
    canUploadAvatar: data.can_upload_avatar ?? false,
    canEditProfile: data.can_edit_profile ?? false,
    description: data.description ?? '',
    sports: data.sports,
    preferred: data.preferred_positions ?? {},
    showNickname: data.show_nickname,
  }
}
