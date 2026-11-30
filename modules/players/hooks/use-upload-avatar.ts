'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { mapPlayer } from '../mappers/player.mapper'
import { cacheSavedPlayer } from '../queries'
import type { PlayerResponse } from '../types/player-reponse'

async function uploadAvatar({ id, file }: { id: string; file: File }) {
  const body = new FormData()
  body.set('avatar', file)
  const response = await fetch(
    `/api/players/${encodeURIComponent(id)}/avatar`,
    {
      method: 'POST',
      body,
    },
  ).catch(() => {
    throw new Error(
      'No se pudo conectar para subir la fotografía. Inténtalo de nuevo.',
    )
  })

  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new Error(
      typeof error?.message === 'string'
        ? error.message
        : 'No se pudo guardar la fotografía.',
    )
  }

  const player: PlayerResponse = await response.json()
  return mapPlayer(player)
}

export function useUploadAvatar() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: uploadAvatar,
    onSuccess: (saved) => cacheSavedPlayer(queryClient, saved),
  })
}
