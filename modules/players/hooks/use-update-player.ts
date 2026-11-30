'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { mapPlayer } from '../mappers/player.mapper'
import { cacheSavedPlayer } from '../queries'
import type { UpdatePlayer } from '../types/player'
import type { PlayerResponse } from '../types/player-reponse'

async function updatePlayer({
  id,
  draft,
}: {
  id: string
  draft: UpdatePlayer
}) {
  const response = await fetch(`/api/players/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draft),
  }).catch(() => {
    throw new Error(
      'No se pudo conectar para guardar el perfil. Inténtalo de nuevo.',
    )
  })

  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new Error(
      typeof error?.message === 'string'
        ? error.message
        : 'No se pudo guardar el perfil.',
    )
  }

  const saved: PlayerResponse = await response.json()
  return mapPlayer(saved)
}

export function useUpdatePlayer() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updatePlayer,
    onSuccess: (saved) => cacheSavedPlayer(queryClient, saved),
  })
}
