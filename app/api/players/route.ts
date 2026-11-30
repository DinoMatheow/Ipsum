import { createAdminClient } from '@/lib/supabase/admin'
import { getMember } from '@/modules/auth/server'
import { isLocalTestRequest } from '@/modules/players/server/local-test-access'
import { createClient } from '@/lib/supabase/server'
import { playerColumns } from '@/modules/players/player-columns'
import { getAvatarAccess } from '@/modules/players/server/avatar-access'
import { withSignedAvatars } from '@/modules/players/server/avatar-storage'
import { boardTimer } from '@/modules/teamboard/performance'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const supabase = await createClient()

  const total = boardTimer('players.get.server')
  const local = isLocalTestRequest(request)
  const auth = boardTimer('players.auth')
  const member = local ? undefined : await getMember(supabase).finally(auth)
  if (!local && !member) {
    return NextResponse.json(
      { message: 'Ingresa al equipo para consultar el plantel.' },
      { status: 401 },
    )
  }
  const reader = local ? createAdminClient() : supabase
  if (!reader) {
    return NextResponse.json(
      { message: 'El plantel no está disponible en este momento.' },
      { status: 503 },
    )
  }
  const database = boardTimer('players.database')
  const accessTimer = boardTimer('players.access')
  const [result, access] = await Promise.all([
    reader
      .from('players')
      .select(playerColumns)
      .order('number', { ascending: true })
      .then((result) => {
        database()
        return result
      }),
    getAvatarAccess(supabase, request, member ?? undefined)
      .catch(() => null)
      .finally(accessTimer),
  ])
  const { data, error } = result

  if (error) {
    console.error(error)

    return NextResponse.json(
      { message: 'Error al obtener los jugadores' },
      { status: 500 },
    )
  }

  const players = await withSignedAvatars(data, access)
  const serialize = boardTimer('players.serialize')
  const response = NextResponse.json(players, {
    headers: { 'Cache-Control': 'private, no-store' },
  })
  serialize()
  total()
  return response
}
