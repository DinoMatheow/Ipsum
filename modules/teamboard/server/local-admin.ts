
import 'server-only'

import { isLocalDevelopmentRequest } from '@/modules/players/server/local-test-access'

export function isLocalTeamAdmin(request: Request) {
  return (
    process.env.TEAMBOARD_LOCAL_ADMIN_MODE === 'true' &&
    isLocalDevelopmentRequest(request)
  )
}
