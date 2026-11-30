
import 'server-only'

import { createAdminClient } from '@/lib/supabase/admin'
import type { User } from '@supabase/supabase-js'
import { getMember } from '@/modules/auth/server'
import type { createClient } from '@/lib/supabase/server'
import { boardTimer } from '@/modules/teamboard/performance'
import { isLocalTeamAdmin } from '@/modules/teamboard/server/local-admin'
import { avatarBucket } from '../avatar-settings'
import { isLocalTestRequest } from './local-test-access'

export async function getAvatarAccess(
  supabase: Awaited<ReturnType<typeof createClient>>,
  request: Request,
  verifiedMember?: User,
) {
  if (!process.env.SUPABASE_SECRET_KEY) return null

  const localTest = isLocalTestRequest(request)
  const localAdmin = isLocalTeamAdmin(request)

  const testPlayer =
    process.env.TEAMBOARD_LOCAL_TEST_PLAYER_ID
      ?.trim()
      .toLowerCase()

  let editorIds: unknown

  if (!localTest) {
    const authTimer = boardTimer('players.auth')

    const member =
      verifiedMember ??
      (await getMember(supabase).finally(authTimer))

    if (!member) return null

    editorIds =
      member.app_metadata.teamboard_avatar_editor_ids
  }

  const admin = createAdminClient()
  if (!admin) return null

  const bucketTimer = boardTimer('players.bucket')

  const bucket = await admin.storage
    .getBucket(avatarBucket)
    .catch(() => null)
    .finally(bucketTimer)

  const privateBucket =
    !bucket?.error && bucket?.data?.public === false

  if (!privateBucket) {
    console.error(
      'El bucket privado de fotografías no está disponible',
    )
  }

  const canEditLocally = (id: string) =>
    localAdmin ||
    (localTest && id === testPlayer)

  return {
    admin,
    privateBucket,

    canUpload: (id: string) =>
      privateBucket &&
      (
        canEditLocally(id) ||
        (
          !localTest &&
          Array.isArray(editorIds) &&
          editorIds.includes(id)
        )
      ),

    canEditProfile: canEditLocally,
  }
}

export type AvatarAccess = Awaited<
  ReturnType<typeof getAvatarAccess>
>
