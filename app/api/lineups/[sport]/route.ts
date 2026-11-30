import { createClient } from '@/lib/supabase/server'
import { getMember, isSameOriginWrite } from '@/modules/auth/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { serializeDraft } from '@/modules/lineups/draft'
import {
  isSport,
  isVersion,
  lineupColumns,
  parseDraft,
  parseSaved,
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
  if (!isSport(sport)) return fail('Deporte inválido.', 400)

  const input = await request.json().catch(() => null)
  const draft = parseDraft(sport, input)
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
        p_draft: serializeDraft(draft),
      })
      .maybeSingle()
    rpc({ sport, status })
    if (error?.code === 'PT422')
      return fail(
        'Hay jugadores inexistentes o que no participan en este deporte.',
        422,
      )
    if (error?.code === 'PGRST202') {
      // Diagnóstico temporal de resolución del RPC en desarrollo local.
      const { code, message, details, hint } = error
      console.error('RPC de alineaciones no disponible', {
        projectHost: new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname,
        code,
        message,
        details,
        hint,
      })
      return fail(
        'PostgREST no encuentra teamboard_save_lineup en el proyecto configurado. Comprueba la firma y recarga la caché del esquema.',
        503,
      )
    }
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
      boardPerf('lineups.confirmed', { sport, version: saved.version })
      return NextResponse.json(saved, { headers })
    }

    const { data: current, error: readError } = await supabase
      .from('lineups')
      .select(lineupColumns)
      .eq('sport', sport)
      .maybeSingle()
    if (readError || !current)
      throw readError ?? new Error('Alineación ausente')
    const latest = parseSaved(current)
    boardPerf('lineups.conflict', {
      sport,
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
