'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { gifRefreshIntervalMs, type PlayerGifResponse } from '../gif-settings'
import { playerGifQueryKey } from '../queries'

function gifEndpoint(id: string) {
  return `/api/players/${encodeURIComponent(id)}/gif`
}

async function gifError(response: Response) {
  const body = await response.json().catch(() => null)
  return new Error(
    typeof body?.message === 'string'
      ? body.message
      : 'El GIF destacado no está disponible.',
    { cause: response.status },
  )
}

export function usePlayerGif(id: string) {
  return useQuery({
    queryKey: playerGifQueryKey(id),
    queryFn: async ({ signal }): Promise<PlayerGifResponse> => {
      const response = await fetch(gifEndpoint(id), {
        signal,
        cache: 'no-store',
      })
      if (!response.ok) throw await gifError(response)
      return response.json()
    },
    gcTime: 0,
    refetchInterval: gifRefreshIntervalMs,
    retry: false,
  })
}

export function useSavePlayerGif(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (file: File | null) => {
      const response = await fetch(gifEndpoint(id), {
        method: file ? 'POST' : 'DELETE',
        body: file,
      }).catch(() => {
        throw new Error(
          'No se pudo confirmar el cambio del GIF. Comprueba su estado antes de reintentar.',
        )
      })
      if (!response.ok) throw await gifError(response)
    },
    onSettled: async () => {
      const queryKey = playerGifQueryKey(id)
      await queryClient.cancelQueries({ queryKey, exact: true })
      await queryClient.invalidateQueries({ queryKey, exact: true })
    },
  })
}
