import { createClient } from '@/lib/supabase/server'
import { isSameOriginWrite } from '@/modules/auth/server'
import {
  avatarAccessMessage,
  avatarBucket,
} from '@/modules/players/avatar-settings'
import { playerColumns } from '@/modules/players/player-columns'
import { playerWriteUnavailableMessage } from '@/modules/players/profile-settings'
import { getAvatarAccess } from '@/modules/players/server/avatar-access'
import { isLocalTeamAdmin } from '@/modules/teamboard/server/local-admin'
import {
  AvatarInputError,
  optimizeAvatar,
  readAvatarFile,
} from '@/modules/players/server/avatar-image'
import {
  isPlayerUuid,
  removeUnreferencedAvatar,
  withSignedAvatars,
} from '@/modules/players/server/avatar-storage'
import { isLocalTestRequest } from '@/modules/players/server/local-test-access'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

function errorResponse(message: string, status: number) {
  return NextResponse.json({ message }, { status })
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const localTest = isLocalTestRequest(request)
  const localAdmin = isLocalTeamAdmin(request)

  if (
    request.headers.has('origin') &&
    !isSameOriginWrite(request) &&
    !localTest &&
    !localAdmin
  ) {
    return errorResponse(avatarAccessMessage, 403)
  }

  try {
    const { id: requestedId } = await params
    const id = requestedId.toLowerCase()
    const access = await getAvatarAccess(await createClient(), request)
    if (!access) return errorResponse(avatarAccessMessage, 403)
    if (!isPlayerUuid(id))
      return errorResponse('El identificador del jugador no es válido.', 400)
    if (!access.privateBucket && access.canEditProfile(id)) {
      return errorResponse(
        'El bucket privado de fotografías no está disponible.',
        503,
      )
    }
    if (!access.canUpload(id)) return errorResponse(avatarAccessMessage, 403)

    const { admin } = access
    const { data: previous, error: lookupError } = await admin
      .from('players')
      .select('avatar_path')
      .eq('id', id)
      .maybeSingle()
    if (lookupError?.code === '42501') {
      return errorResponse(playerWriteUnavailableMessage, 503)
    }
    if (lookupError) throw lookupError
    if (!previous) return errorResponse('El jugador no existe.', 404)

    const image = await optimizeAvatar(await readAvatarFile(request))
    const path = `${id}/${crypto.randomUUID()}.webp`
    const { error: uploadError } = await admin.storage
      .from(avatarBucket)
      .upload(path, image, {
        contentType: 'image/webp',
        upsert: false,
      })
    if (uploadError) {
      console.error('Error de Storage al subir una fotografía', {
        id,
        path,
        name: uploadError.name,
      })
      return errorResponse(
        'No se pudo subir la fotografía. Inténtalo de nuevo.',
        502,
      )
    }

    const update = admin
      .from('players')
      .update({ avatar_path: path })
      .eq('id', id)
    const {
      data: saved,
      error,
      status,
    } = await (
      previous.avatar_path === null
        ? update.is('avatar_path', null)
        : update.eq('avatar_path', previous.avatar_path)
    )
      .select(playerColumns)
      .maybeSingle()

    if (error) {
      // A transport error may arrive before the database finishes committing.
      if (status >= 400 && status < 500) {
        await removeUnreferencedAvatar(admin, id, path)
      } else {
        console.error(
          'Resultado incierto al asociar fotografía. Revisar limpieza.',
          { id, path },
        )
      }
      if (error.code === '42501') {
        return errorResponse(playerWriteUnavailableMessage, 503)
      }
      throw error
    }
    if (!saved) {
      await removeUnreferencedAvatar(admin, id, path)
      return errorResponse(
        'La fotografía cambió mientras guardabas. Vuelve a intentarlo.',
        409,
      )
    }

    await removeUnreferencedAvatar(admin, id, previous.avatar_path)
    const [player] = await withSignedAvatars([saved], access)
    return NextResponse.json(player, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (error) {
    if (error instanceof AvatarInputError)
      return errorResponse(error.message, error.status)
    console.error('Error al actualizar la fotografía del jugador')
    return errorResponse(
      'No se pudo confirmar el guardado de la fotografía.',
      500,
    )
  }
}
