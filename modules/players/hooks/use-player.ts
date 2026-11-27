'use client'

import { useQuery } from '@tanstack/react-query'
import { mapPlayer } from '../mappers/player.mapper'
import type { Player } from '../types/player'
import { PlayerResponse } from '../types/player-reponse'

async function getPlayers(): Promise<Player[]> {
  const response = await fetch('/api/players')

  if (!response.ok) {
    throw new Error('Error al obtener los jugadores')
  }

  const data: PlayerResponse[] = await response.json()

  return data.map(mapPlayer)
  
}

export function usePlayers() {
  return useQuery({
    queryKey: ['players'],
    queryFn: getPlayers,
  })
}