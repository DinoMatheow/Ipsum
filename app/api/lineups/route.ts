import { getMember } from '@/modules/auth/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { lineupColumns, parseSaved } from '@/modules/lineups/server/lineups'
import type { LineupSnapshot } from '@/modules/lineups/types/lineup'
import { isLocalTeamAdmin } from '@/modules/teamboard/server/local-admin'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const localAdmin = isLocalTeamAdmin(request)
  const member = await getMember(await createClient())
  if (!localAdmin && !member) {
    return NextResponse.json(
      { message: 'Ingresa al equipo para consultar las alineaciones.' },
      { status: 401 },
    )
  }
  const admin = createAdminClient()
  if (!admin) {
    return NextResponse.json(
      { message: 'La lectura de alineaciones no está disponible.' },
      { status: 503 },
    )
  }

  try {
    // Membership is verified above. The browser's database role does not need
    // direct access to lineups to reload a snapshot after a private broadcast.
    const { data, error } = await admin
      .from('lineups')
      .select(lineupColumns)
    if (error) throw error
    const rows = data.map(parseSaved)
    const football = rows.find((row) => row.sport === 'football')
    const basketball = rows.find((row) => row.sport === 'basketball')
    const volleyball = rows.find((row) => row.sport === 'volleyball')
    if (!football || !basketball || !volleyball || rows.length !== 3) {
      throw new Error('Se requieren las tres alineaciones')
    }

    return NextResponse.json(
      {
        lineups: { football, basketball, volleyball },
        canWrite: Boolean(member),
      } satisfies LineupSnapshot,
      { headers: { 'Cache-Control': 'private, no-store' } },
    )
  } catch {
    return NextResponse.json(
      { message: 'No se pudieron cargar las alineaciones.' },
      { status: 503 },
    )
  }
}
