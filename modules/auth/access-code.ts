import 'server-only'

import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { isIP } from 'node:net'

export function matchesAccessCode(candidate: string, expected: string) {
  const digest = (value: string) => createHash('sha256').update(value).digest()
  return timingSafeEqual(digest(candidate), digest(expected))
}

export function accessAttemptKey(request: Request, secret: string) {
  // Only use the platform-provided address on Vercel. The global database
  // limit also applies across deployments and across source addresses.
  const address =
    process.env.VERCEL === '1'
      ? request.headers.get('x-vercel-forwarded-for')?.trim()
      : undefined
  const source = address && isIP(address) ? address : 'shared'
  return createHmac('sha256', secret).update(source).digest('hex')
}
