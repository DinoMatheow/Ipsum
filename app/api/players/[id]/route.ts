import { createClient } from '@/lib/supabase/server'
import { isSameOriginWrite } from '@/modules/auth/server'
import { sports } from '@/modules/lineups/config/sports'
import { playerColumns } from '@/modules/players/player-columns'
import { isLocalTeamAdmin } from '@/modules/teamboard/server/local-admin'
import {
  descriptionMaxLength,
  nicknameMaxLength,
  playerEditingDisabledMessage,
  playerWriteUnavailableMessage,
} from '@/modules/players/profile-settings'
import { getAvatarAccess } from '@/modules/players/server/avatar-access'
import {
  isPlayerUuid,
  withSignedAvatars,
} from '@/modules/players/server/avatar-storage'
import { isLocalTestRequest } from '@/modules/players/server/local-test-access'
import type { UpdatePlayer } from '@/modules/players/types/player'
import { NextResponse } from 'next/server'

const editableFields = ['nickname', 'description', 'preferred', 'showNickname']

function errorResponse(message: string, status: number) {
  return NextResponse.json({ message }, { status })
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const localTest = isLocalTestRequest(request)
  const localAdmin = isLocalTeamAdmin(request)

  if (!localTest && !localAdmin && !isSameOriginWrite(request)) {
    return errorResponse(playerEditingDisabledMessage, 403)
  }

  const { id: requestedId } = await params
  const id = requestedId.toLowerCase()
  if (!isPlayerUuid(id)) {
    return errorResponse(
      'El identificador del jugador debe ser un UUID válido.',
      400,
    )
  }

  try {
    const access = await getAvatarAccess(await createClient(), request)
    if (!access?.canEditProfile(id)) {
      return errorResponse(playerEditingDisabledMessage, 403)
    }

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return errorResponse(
        'El cuerpo de la solicitud debe ser JSON válido.',
        400,
      )
    }

    if (
      !isObject(body) ||
      Object.keys(body).some((key) => !editableFields.includes(key))
    ) {
      return errorResponse(
        'La solicitud contiene campos que no se pueden editar.',
        400,
      )
    }

    const { nickname, description, preferred, showNickname } = body
    if (typeof nickname !== 'string' || nickname.length > nicknameMaxLength) {
      return errorResponse(
        'El apodo debe tener como máximo 30 caracteres.',
        400,
      )
    }
    if (
      typeof description !== 'string' ||
      description.length > descriptionMaxLength
    ) {
      return errorResponse(
        'La descripción debe tener como máximo 250 caracteres.',
        400,
      )
    }
    if (typeof showNickname !== 'boolean' || !isObject(preferred)) {
      return errorResponse(
        'El formato del nombre visible o de las posiciones no es válido.',
        400,
      )
    }

    const positions: UpdatePlayer['preferred'] = {}
    for (const [key, position] of Object.entries(preferred)) {
      const sport = sports.find((item) => item.key === key)
      if (
        !sport ||
        typeof position !== 'string' ||
        !Object.hasOwn(sport.positionNames, position)
      ) {
        return errorResponse(
          'Hay una posición preferida que no es válida para su deporte.',
          400,
        )
      }
      positions[sport.key] = position
    }

    const { admin } = access
    const { data: player, error } = await admin
      .from('players')
      .select('sports')
      .eq('id', id)
      .maybeSingle()

    if (error?.code === '42501') {
      return errorResponse(playerWriteUnavailableMessage, 503)
    }
    if (error) throw error
    if (!player) return errorResponse('El jugador no existe.', 404)

    const preferredSports = Object.keys(positions)
    if (preferredSports.some((sport) => !player.sports.includes(sport))) {
      return errorResponse(
        'El jugador debe participar en cada deporte indicado.',
        400,
      )
    }

    const update = admin
      .from('players')
      .update({
        nickname,
        description,
        preferred_positions: positions,
        show_nickname: showNickname,
      })
      .eq('id', id)

    const { data: saved, error: saveError } = await (
      preferredSports.length
        ? update.contains('sports', preferredSports)
        : update
    )
      .select(playerColumns)
      .maybeSingle()

    if (saveError?.code === '42501') {
      return errorResponse(playerWriteUnavailableMessage, 503)
    }
    if (saveError) throw saveError
    if (!saved) {
      return errorResponse(
        'El perfil no se actualizó. Vuelve a cargar el plantel.',
        409,
      )
    }

    const [updated] = await withSignedAvatars([saved], access)
    return NextResponse.json(updated, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch {
    console.error('Error al actualizar el perfil del jugador')
    return errorResponse(
      'No se pudo procesar la actualización del jugador.',
      500,
    )
  }
}
