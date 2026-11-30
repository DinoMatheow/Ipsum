import { getMember } from '@/modules/auth/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { parseIdentity } from '@/modules/lineups/identity'
import { readLineup } from '@/modules/lineups/server/lineups'
import type { LineupSnapshot } from '@/modules/lineups/types/lineup'
import { isLocalTeamAdmin } from '@/modules/teamboard/server/local-admin'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const member = await getMember(await createClient())
  if (!member && !isLocalTeamAdmin(request)) {
    return NextResponse.json(
      { message: 'Ingresa al equipo para consultar las alineaciones.' },
      { status: 401 },
    )
  }
  const params = new URL(request.url).searchParams
  const identity = parseIdentity(
    params.get('sport'),
    params.get('mode'),
    params.get('formation'),
  )
  if (!identity)
    return NextResponse.json(
      { message: 'Alineación inválida.' },
      { status: 400 },
    )

  try {
    const admin = createAdminClient()
    if (!admin) throw new Error('Credencial de servidor ausente')
    const lineup = await readLineup(admin, identity)
    if (!lineup)
      return NextResponse.json(
        { message: 'La alineación todavía no está disponible.' },
        { status: 404 },
      )

    return NextResponse.json(
      { lineup, canWrite: Boolean(member) } satisfies LineupSnapshot,
      { headers: { 'Cache-Control': 'private, no-store' } },
    )
  } catch {
    return NextResponse.json(
      { message: 'No se pudo cargar la alineación.' },
      { status: 503 },
    )
  }
}
