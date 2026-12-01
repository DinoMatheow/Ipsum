import 'server-only'

import { createAdminClient } from '@/lib/supabase/admin'
import type { User } from '@supabase/supabase-js'
import { getMember } from '@/modules/auth/server'
import type { createClient } from '@/lib/supabase/server'
import { boardTimer } from '@/modules/teamboard/performance'
import { isLocalTeamAdmin } from '@/modules/teamboard/server/local-admin'
import { isLocalTestRequest } from './local-test-access'

export async function getPlayerProfileAccess(
  supabase: Awaited<ReturnType<typeof createClient>>,
  request: Request,
  verifiedMember?: User,
) {
  if (!process.env.SUPABASE_SECRET_KEY) return null

  const localTest = isLocalTestRequest(request)
  const localAdmin = isLocalTeamAdmin(request)
  const memberEditingEnabled =
    process.env.IPSUM_MEMBER_PROFILE_EDITING === 'true'

  const testPlayer =
    process.env.TEAMBOARD_LOCAL_TEST_PLAYER_ID?.trim().toLowerCase()

  let editorIds: unknown
  let canEditAsMember = false

  if (!localTest || memberEditingEnabled) {
    const authTimer = boardTimer('players.auth')

    const member =
      verifiedMember ?? (await getMember(supabase).finally(authTimer))

    if (!member && !localTest) return null

    canEditAsMember = memberEditingEnabled && Boolean(member)
    editorIds = member?.app_metadata.teamboard_avatar_editor_ids
  }

  const admin = createAdminClient()
  if (!admin) return null

  const canEditProfile = (id: string) =>
    canEditAsMember || localAdmin || (localTest && id === testPlayer)

  return { admin, canEditProfile, editorIds, localTest }
}
