import { createClient } from '@/lib/supabase/server'
import { getMember, isSameOriginWrite } from '@/modules/auth/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { serializeDraft } from '@/modules/lineups/draft'
import { isVersion, parseIdentity } from '@/modules/lineups/identity'
import {
  parseDraft,
  parseSaved,
  readLineup,
} from '@/modules/lineups/server/lineups'
import { boardPerf, boardTimer } from '@/modules/teamboard/performance'
import { NextResponse } from 'next/server'

function fail(message: string, status: number) {
  return NextResponse.json({ message }, { status })
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ sport: string }> },
) {
  if (!isSameOriginWrite(request))
    return fail('El origen de la solicitud no está autorizado.', 403)
  if (!(await getMember(await createClient()))) {
    return fail('Ingresa al equipo para editar alineaciones.', 401)
  }
  const { sport } = await params
  const query = new URL(request.url).searchParams
  const identity = parseIdentity(
    sport,
    query.get('mode'),
    query.get('formation'),
  )
  if (!identity) return fail('Alineación inválida.', 400)

  const input = await request.json().catch(() => null)
  const draft = parseDraft(identity.sport, input?.placements)
  if (!draft || !isVersion(input.version))
    return fail('Alineación o versión inválida.', 400)

  const supabase = createAdminClient()
  if (!supabase)
    return fail('La escritura de alineaciones no está disponible.', 503)
  const headers = { 'Cache-Control': 'private, no-store' }

  try {
    const rpc = boardTimer('lineups.rpc')
    const { data, error, status } = await supabase
      .rpc('teamboard_save_lineup', {
        p_sport: sport,
        p_version: input.version,
        p_mode: identity.mode,
        p_formation: identity.formation,
        p_placements: serializeDraft(draft),
      })
      .maybeSingle()
    rpc({ ...identity, status })
    if (error?.code === 'PT422')
      return fail(
        'Hay jugadores inexistentes o que no participan en este deporte.',
        422,
      )
    if (error?.code === 'PGRST202')
      return fail(
        'El guardado requiere la migración de alineaciones independientes.',
        503,
      )
    if (error?.code === '42501') {
      console.error('Supabase rechazó el guardado de alineaciones', error.code)
      return fail(
        'Revisa los permisos de service_role para guardar alineaciones.',
        503,
      )
    }
    if (error) {
      console.error('Error de Supabase al guardar la alineación', error.code)
      throw error
    }
    if (data) {
      const saved = parseSaved(data)
      boardPerf('lineups.confirmed', { ...identity, version: saved.version })
      return NextResponse.json(saved, { headers })
    }

    const latest = await readLineup(supabase, identity)
    if (!latest) return fail('La alineación todavía no está disponible.', 404)
    boardPerf('lineups.conflict', {
      ...identity,
      baseVersion: input.version,
      currentVersion: latest.version,
    })
    return NextResponse.json(
      {
        message:
          'La alineación cambió en otra sesión. Revisa la versión actual antes de editar.',
        current: latest,
      },
      { status: 409, headers },
    )
  } catch {
    return fail(
      'No se pudo guardar la alineación. Comprueba la configuración de Supabase.',
      503,
    )
  }
}
