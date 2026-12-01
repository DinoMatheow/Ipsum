import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { getMember, isSameOriginWrite } from '@/modules/auth/server'
import {
  gifBucket,
  gifLifetimeSeconds,
  type PlayerGifResponse,
} from '@/modules/players/gif-settings'
import { isPlayerUuid } from '@/modules/players/server/avatar-storage'
import { GifInputError, readGif } from '@/modules/players/server/gif-image'
import { getPlayerProfileAccess } from '@/modules/players/server/profile-access'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

type Admin = NonNullable<ReturnType<typeof createAdminClient>>
type Context = { params: Promise<{ id: string }> }
const headers = { 'Cache-Control': 'private, no-store' }

function errorResponse(message: string, status: number) {
  return NextResponse.json({ message }, { headers, status })
}

function gifVersion(id: string, path: string) {
  const [folder, file, extra] = path.split('/')
  const version = file?.slice(0, -4)
  return folder === id &&
    extra === undefined &&
    file?.endsWith('.gif') &&
    version &&
    isPlayerUuid(version)
    ? version
    : null
}

async function privateStorage(admin: Admin) {
  const { data, error } = await admin.storage.getBucket(gifBucket)
  return !error && data?.public === false ? admin.storage.from(gifBucket) : null
}

function getGifPath(admin: Admin, id: string) {
  return admin
    .from('players')
    .select('gif_path')
    .eq('id', id)
    .maybeSingle<{ gif_path: string | null }>()
}

async function removeUnreferencedGif(
  admin: Admin,
  storage: NonNullable<Awaited<ReturnType<typeof privateStorage>>>,
  id: string,
  path: string | null,
) {
  if (!path || !gifVersion(id, path)) return

  try {
    const { data, error } = await getGifPath(admin, id)
    if (error) throw error
    if (data?.gif_path === path) return
    const { error: removeError } = await storage.remove([path])
    if (removeError) throw removeError
  } catch {
    console.error('Limpieza de GIF pendiente', { id, path })
  }
}

export async function GET(_request: Request, { params }: Context) {
  const id = (await params).id.toLowerCase()
  if (!isPlayerUuid(id))
    return errorResponse('El identificador del jugador no es válido.', 400)

  try {
    if (!(await getMember(await createClient()))) {
      return errorResponse('Ingresa al equipo para consultar el GIF.', 401)
    }
    const admin = createAdminClient()
    if (!admin)
      return errorResponse('El GIF destacado no está disponible.', 503)

    const { data: player, error } = await getGifPath(admin, id)
    if (error) return errorResponse('El GIF destacado no está disponible.', 503)
    if (!player) return errorResponse('El jugador no existe.', 404)

    if (!player.gif_path) {
      return NextResponse.json<PlayerGifResponse>(
        { url: null, version: null },
        { headers },
      )
    }
    const version = gifVersion(id, player.gif_path)
    const storage = version && (await privateStorage(admin))
    if (!storage)
      return errorResponse('El GIF destacado no está disponible.', 503)

    const { data, error: signError } = await storage.createSignedUrl(
      player.gif_path,
      gifLifetimeSeconds,
    )
    if (signError || !data?.signedUrl)
      return errorResponse('No se pudo abrir el GIF destacado.', 502)
    return NextResponse.json<PlayerGifResponse>(
      { url: data.signedUrl, version },
      { headers },
    )
  } catch {
    return errorResponse('No se pudo consultar el GIF destacado.', 500)
  }
}

async function writeGif(
  request: Request,
  { params }: Context,
  remove: boolean,
) {
  if (!isSameOriginWrite(request)) {
    return errorResponse('No tienes permiso para modificar este GIF.', 403)
  }

  const id = (await params).id.toLowerCase()
  if (!isPlayerUuid(id))
    return errorResponse('El identificador del jugador no es válido.', 400)

  // If a write times out, its commit may still be in flight.
  let pendingPath: string | null = null
  try {
    const supabase = await createClient()
    const member = await getMember(supabase)
    if (!member)
      return errorResponse('Ingresa al equipo para modificar el GIF.', 401)
    const access = await getPlayerProfileAccess(supabase, request, member)
    if (!access?.canEditProfile(id)) {
      return errorResponse('No tienes permiso para modificar este GIF.', 403)
    }

    const { admin } = access
    const { data: previous, error: lookupError } = await getGifPath(admin, id)
    if (lookupError)
      return errorResponse('El GIF destacado no está disponible.', 503)
    if (!previous) return errorResponse('El jugador no existe.', 404)
    if (remove && previous.gif_path === null)
      return new Response(null, { headers, status: 204 })

    const storage = await privateStorage(admin)
    if (!storage)
      return errorResponse('El bucket privado de GIFs no está disponible.', 503)

    let path: string | null = null
    if (!remove) {
      const gif = await readGif(request)
      path = `${id}/${crypto.randomUUID()}.gif`
      pendingPath = path
      const { error: uploadError } = await storage.upload(path, gif, {
        contentType: 'image/gif',
        cacheControl: '0',
        upsert: false,
      })
      if (uploadError) {
        console.error('Carga de GIF sin confirmar', { id, path })
        return errorResponse(
          'No se pudo subir el GIF. Inténtalo de nuevo.',
          502,
        )
      }
    } else {
      pendingPath = previous.gif_path
    }

    const update = admin.from('players').update({ gif_path: path }).eq('id', id)
    const {
      data: saved,
      error,
      status,
    } = await (
      previous.gif_path === null
        ? update.is('gif_path', null)
        : update.eq('gif_path', previous.gif_path)
    )
      .select('id')
      .maybeSingle()

    if (error) {
      // Only remove the candidate when PostgreSQL confirms rejection.
      if (
        status >= 400 &&
        status < 500 &&
        /^(22|23|42)[A-Z0-9]{3}$/.test(error.code)
      ) {
        await removeUnreferencedGif(admin, storage, id, path)
        pendingPath = null
      }
      if (error.code === '42501')
        return errorResponse('El GIF destacado no está disponible.', 503)
      throw error
    }
    if (!saved) {
      await removeUnreferencedGif(admin, storage, id, path)
      return errorResponse(
        'El GIF cambió mientras editabas. Vuelve a intentarlo.',
        409,
      )
    }

    await removeUnreferencedGif(admin, storage, id, previous.gif_path)
    return new Response(null, { headers, status: 204 })
  } catch (error) {
    if (error instanceof GifInputError)
      return errorResponse(error.message, error.status)
    if (pendingPath)
      console.error('Cambio de GIF sin confirmar', { id, path: pendingPath })
    return errorResponse('No se pudo confirmar el cambio del GIF.', 500)
  }
}

export function POST(request: Request, context: Context) {
  return writeGif(request, context, false)
}

export function DELETE(request: Request, context: Context) {
  return writeGif(request, context, true)
}
