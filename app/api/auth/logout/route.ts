import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isSameOriginWrite } from '@/modules/auth/server'

export async function POST(request: Request) {
  if (!isSameOriginWrite(request))
    return new NextResponse(null, { status: 403 })
  const supabase = await createClient()
  const { error } = await supabase.auth.signOut({ scope: 'local' })
  return new NextResponse(null, {
    status: error ? 503 : 204,
    headers: { 'Cache-Control': 'private, no-store' },
  })
}
