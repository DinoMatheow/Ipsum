'use client'

import { boardTimer } from '@/modules/teamboard/performance'
import { avatarRefreshIntervalMs } from '../avatar-settings'
import { useQuery } from '@tanstack/react-query'
import { mapPlayer } from '../mappers/player.mapper'
import type { Player } from '../types/player'
import { playersQueryKey } from '../queries'
import type { PlayerResponse } from '../types/player-reponse'

async function getPlayers({
  signal,
}: {
  signal: AbortSignal
}): Promise<Player[]> {
  const get = boardTimer('players.get.browser')
  const response = await fetch('/api/players', { signal })

  if (!response.ok) {
    throw new Error('Error al obtener los jugadores', {
      cause: response.status,
    })
  }

  const data: PlayerResponse[] = await response.json()

  const players = data.map(mapPlayer)
  get({ status: response.status })
  return players
}

export function usePlayers() {
  return useQuery({
    queryKey: playersQueryKey,
    queryFn: getPlayers,
    refetchInterval: (query) =>
      query.state.data?.some(({ hasPrivateAvatar }) => hasPrivateAvatar)
        ? avatarRefreshIntervalMs
        : false,
  })
}
