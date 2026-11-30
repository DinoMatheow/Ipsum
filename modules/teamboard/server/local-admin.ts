import 'server-only'

import { isLocalTestRequest } from '@/modules/players/server/local-test-access'

export function isLocalTeamAdmin(request: Request) {
  return (
    process.env.TEAMBOARD_LOCAL_ADMIN_MODE === 'true' &&
    isLocalTestRequest(request)
  )
}
