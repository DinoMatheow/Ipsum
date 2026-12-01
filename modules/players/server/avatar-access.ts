import 'server-only'

import type { User } from '@supabase/supabase-js'
import type { createClient } from '@/lib/supabase/server'
import { boardTimer } from '@/modules/teamboard/performance'
import { avatarBucket } from '../avatar-settings'
import { getPlayerProfileAccess } from './profile-access'

export async function getAvatarAccess(
  supabase: Awaited<ReturnType<typeof createClient>>,
  request: Request,
  verifiedMember?: User,
) {
  const access = await getPlayerProfileAccess(supabase, request, verifiedMember)
  if (!access) return null

  const { admin, canEditProfile, editorIds, localTest } = access
  const bucketTimer = boardTimer('players.bucket')

  const bucket = await admin.storage
    .getBucket(avatarBucket)
    .catch(() => null)
    .finally(bucketTimer)

  const privateBucket = !bucket?.error && bucket?.data?.public === false

  if (!privateBucket) {
    console.error('El bucket privado de fotografías no está disponible')
  }

  return {
    admin,
    privateBucket,

    canUpload: (id: string) =>
      privateBucket &&
      (canEditProfile(id) ||
        (!localTest && Array.isArray(editorIds) && editorIds.includes(id))),

    canEditProfile,
  }
}

export type AvatarAccess = Awaited<ReturnType<typeof getAvatarAccess>>
