import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { accessAttemptKey, matchesAccessCode } from '@/modules/auth/access-code'
import {
  getMember,
  hasAuthCookie,
  isSameOriginWrite,
  loginDiagnostic,
  loginErrorFields,
} from '@/modules/auth/server'

function fail(message: string, status: number, retryAfter?: number) {
  return NextResponse.json(
    { message },
    {
      status,
      headers: {
        'Cache-Control': 'private, no-store',
        ...(retryAfter ? { 'Retry-After': String(retryAfter) } : {}),
      },
    },
  )
}

export async function POST(request: Request) {
  if (!isSameOriginWrite(request)) {
    loginDiagnostic('origin.rejected')
    return fail('Abre la pantalla de ingreso e inténtalo de nuevo.', 403)
  }
  if (
    !request.headers
      .get('content-type')
      ?.toLowerCase()
      .startsWith('application/json')
  ) {
    return fail('Envía el código desde la pantalla de ingreso.', 415)
  }

  const code = process.env.IPSUM_ACCESS_CODE?.trim()
  const admin = createAdminClient()
  if (!code || !admin) {
    loginDiagnostic('configuration.missing', {
      codeConfigured: Boolean(code),
      adminConfigured: Boolean(admin),
    })
    return fail('El ingreso al equipo aún no está configurado.', 503)
  }

  const input = await request.json().catch(() => null)
  const candidate = typeof input?.code === 'string' ? input.code.trim() : ''
  if (!candidate || candidate.length > 256) {
    loginDiagnostic('code.invalid_input')
    return fail('Ingresa un código válido.', 400)
  }

  const {
    data: retryAfter,
    error: rateError,
    status: rateStatus,
  } = await admin.rpc('ipsum_take_login_attempt', {
    p_source: accessAttemptKey(request, process.env.SUPABASE_SECRET_KEY!),
  })
  if (rateError || typeof retryAfter !== 'number') {
    loginDiagnostic('limiter.failed', {
      ...loginErrorFields(rateError),
      upstreamStatus: rateStatus,
      projectHost: new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname,
    })
    if (rateError?.code === 'PGRST202') {
      return fail(
        'Supabase no encuentra el limitador de ingreso en el proyecto configurado.',
        503,
      )
    }
    if (rateError?.code === '42501') {
      return fail(
        'El servidor no tiene permiso para usar el limitador de ingreso.',
        503,
      )
    }
    return fail('El ingreso no está disponible en este momento.', 503)
  }
  if (retryAfter > 0) {
    loginDiagnostic('limiter.blocked', { retryAfter })
    return fail(
      'Demasiados intentos. Espera unos minutos y vuelve a intentar.',
      429,
      retryAfter,
    )
  }
  if (!matchesAccessCode(candidate, code)) {
    loginDiagnostic('code.rejected')
    return fail('El código de acceso es incorrecto.', 401)
  }
  loginDiagnostic('code.accepted')

  const supabase = await createClient()
  if (await getMember(supabase)) {
    loginDiagnostic('session.reused')
    return new NextResponse(null, {
      status: 204,
      headers: { 'Cache-Control': 'private, no-store' },
    })
  }
  let createdUser: string | undefined
  let stage = 'auth.anonymous'

  try {
    const { data, error } = await supabase.auth.signInAnonymously()
    if (error || !data.session || !data.user) {
      loginDiagnostic('auth.anonymous.failed', loginErrorFields(error))
      if (error?.status === 429)
        return fail(
          'Supabase limitó los ingresos. Vuelve a intentar más tarde.',
          429,
        )
      return fail(
        'No se pudo iniciar sesión. Comprueba que el acceso anónimo esté habilitado.',
        503,
      )
    }
    createdUser = data.user.id
    loginDiagnostic('auth.anonymous.ready')
    stage = 'membership.assign'
    const { error: updateError } = await admin.auth.admin.updateUserById(
      createdUser,
      {
        app_metadata: { teamboard_member: true },
      },
    )
    if (updateError) throw updateError
    loginDiagnostic('membership.assigned')
    stage = 'session.refresh'

    const { data: refreshed, error: refreshError } =
      await supabase.auth.refreshSession({
        refresh_token: data.session.refresh_token,
      })
    if (refreshError || !refreshed.session)
      throw refreshError ?? new Error('Sesión no renovada')
    loginDiagnostic('session.refreshed')
    stage = 'session.claims'
    const { data: verified, error: claimsError } =
      await supabase.auth.getClaims(refreshed.session.access_token)
    const metadata = verified?.claims.app_metadata as
      { teamboard_member?: unknown } | undefined
    if (
      claimsError ||
      metadata?.teamboard_member !== true ||
      verified?.claims.sub !== createdUser
    )
      throw claimsError ?? new Error('Membresía ausente del JWT')

    loginDiagnostic('session.claims_verified')
    if (process.env.NODE_ENV === 'development') {
      loginDiagnostic('session.response', {
        cookieStaged: await hasAuthCookie(),
      })
    }
    return new NextResponse(null, {
      status: 204,
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (error) {
    loginDiagnostic(`${stage}.failed`, loginErrorFields(error))
    if (createdUser) {
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
      const { error: cleanupError } =
        await admin.auth.admin.deleteUser(createdUser)
      if (cleanupError)
        loginDiagnostic(
          'session.cleanup.failed',
          loginErrorFields(cleanupError),
        )
    }
    return fail(
      'No se pudo activar el acceso al equipo. Vuelve a intentar.',
      503,
    )
  }
}
