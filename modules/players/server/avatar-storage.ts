import 'server-only'

import { boardTimer } from '@/modules/teamboard/performance'
import { avatarBucket, avatarLifetimeSeconds } from '../avatar-settings'
import type { PlayerResponse } from '../types/player-reponse'
import type { AvatarAccess } from './avatar-access'

const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export function isPlayerUuid(id: string) {
  return id.length === 36 && uuidPattern.test(id)
}

function isPlayerAvatar(playerId: string, path: string) {
  if (!isPlayerUuid(playerId)) return false
  const parts = path.split('/')
  const [folder, filename] = parts
  return (
    parts.length === 2 &&
    folder === playerId &&
    /^[a-z0-9][a-z0-9._-]*\.(webp|png|jpe?g)$/i.test(filename ?? '')
  )
}

export async function withSignedAvatars(
  players: PlayerResponse[],
  access: AvatarAccess,
) {
  const paths = new Map<string, string>()
  if (access?.privateBucket) {
    for (const { id, avatar_path } of players) {
      if (avatar_path && isPlayerAvatar(id, avatar_path))
        paths.set(id, avatar_path)
    }
  }
  const urls = new Map<string, string>()

  if (access && paths.size) {
    const sign = boardTimer('players.sign')
    try {
      const { data, error } = await access.admin.storage
        .from(avatarBucket)
        .createSignedUrls([...paths.values()], avatarLifetimeSeconds)

      if (error) {
        console.error('Error al firmar las fotografías del plantel', error.name)
      }
      for (const item of data ?? []) {
        if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl)
      }
    } catch {
      console.error('No se pudieron firmar las fotografías del plantel')
    } finally {
      sign({ count: paths.size })
    }
  }

  return players.map((player): PlayerResponse => {
    const path = paths.get(player.id)
    return {
      ...player,
      avatar_path: null,
      avatar_url: path ? (urls.get(path) ?? null) : null,
      has_private_avatar: Boolean(path),
      can_upload_avatar: access?.canUpload(player.id) ?? false,
      can_edit_profile: access?.canEditProfile(player.id) ?? false,
    }
  })
}

export async function removeUnreferencedAvatar(
  admin: NonNullable<AvatarAccess>['admin'],
  playerId: string,
  path: string | null,
) {
  if (!path || !isPlayerAvatar(playerId, path)) return

  try {
    const { data, error } = await admin
      .from('players')
      .select('id')
      .eq('avatar_path', path)
      .limit(1)
    if (error) throw error
    if (!data || data.length) return

    const { error: removeError } = await admin.storage
      .from(avatarBucket)
      .remove([path])
    if (removeError) throw removeError
  } catch {
    console.error('Limpieza de fotografía pendiente', { playerId, path })
  }
}
