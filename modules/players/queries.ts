import type { QueryClient } from '@tanstack/react-query'
import type { Player } from './types/player'

export const playersQueryKey = ['players'] as const

export const playerGifsQueryKey = ['player-gif'] as const
export const playerGifQueryKey = (id: string) =>
  [...playerGifsQueryKey, id] as const

export async function cacheSavedPlayer(
  queryClient: QueryClient,
  saved: Player,
) {
  await queryClient.cancelQueries({ queryKey: playersQueryKey })
  queryClient.setQueryData<Player[]>(playersQueryKey, (players) =>
    players?.map((player) => (player.id === saved.id ? saved : player)),
  )
  void queryClient.invalidateQueries({ queryKey: playersQueryKey })
}
