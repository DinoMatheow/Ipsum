import 'server-only'

import type { User } from '@supabase/supabase-js'
import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { isLocalTestRequest } from '@/modules/players/server/local-test-access'

type ServerClient = Awaited<ReturnType<typeof createClient>>

export async function getMember(supabase: ServerClient) {
  const { data, error } = await supabase.auth.getUser()
  return verifiedMember(data.user, error)
}

function verifiedMember(user: User | null, error: unknown) {
  return !error && user?.app_metadata.teamboard_member === true ? user : null
}

export function loginDiagnostic(
  stage: string,
  fields: Record<string, string | number | boolean> = {},
) {
  if (process.env.NODE_ENV === 'development') {
    console.debug('[ipsum:login]', stage, JSON.stringify(fields))
  }
}

export function loginErrorFields(error: unknown) {
  if (!error || typeof error !== 'object') return {}
  const { code, status } = error as { code?: unknown; status?: unknown }
  return {
    ...(typeof code === 'string' && /^[a-zA-Z0-9_]{1,64}$/.test(code)
      ? { code }
      : {}),
    ...(typeof status === 'number' ? { status } : {}),
  }
}

export async function hasAuthCookie() {
  const store = await cookies()
  return store
    .getAll()
    .some(
      ({ name, value }) =>
        Boolean(value) && /^sb-.+-auth-token(?:\.\d+)?$/.test(name),
    )
}

export const getPageMember = cache(async () => {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getUser()
  const member = verifiedMember(data.user, error)
  if (process.env.NODE_ENV === 'development') {
    loginDiagnostic('page.session', {
      cookiePresent: await hasAuthCookie(),
      member: Boolean(member),
      ...loginErrorFields(error),
    })
  }
  return member
})

export async function isLocalBoardRequest() {
  const incoming = await headers()
  const host = incoming.get('host')
  if (!host || !/^(localhost|127\.0\.0\.1):\d+$/.test(host)) return false
  return isLocalTestRequest(
    new Request(`http://${host}`, { headers: incoming }),
  )
}

export function isSameOriginWrite(request: Request) {
  const origin = request.headers.get('origin')
  const host = request.headers.get('host')
  const site = request.headers.get('sec-fetch-site')
  // Next can normalize either loopback hostname in request.url. Host is the
  // actual HTTP authority, and browsers cannot override it in a request.
  const { protocol } = new URL(request.url)
  return Boolean(
    host &&
    origin === `${protocol}//${host}` &&
    (!site || site === 'same-origin'),
  )
}
