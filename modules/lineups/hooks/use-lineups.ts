import { boardTimer } from '@/modules/teamboard/performance'
import { useQuery } from '@tanstack/react-query'
import {
  LineupRequestError,
  lineupsQueryKey,
  reconcileSnapshot,
} from '../queries'
import type { LineupSnapshot } from '../types/lineup'

export function useLineups(live: boolean) {
  return useQuery<LineupSnapshot, LineupRequestError>({
    queryKey: lineupsQueryKey,
    queryFn: async ({ signal }) => {
      const get = boardTimer('lineups.get.browser')
      const response = await fetch('/api/lineups', {
        signal,
        cache: 'no-store',
      })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw new LineupRequestError(
          body?.message ?? 'No se pudieron cargar las alineaciones.',
          response.status,
        )
      }
      const snapshot = await response.json()
      get({ status: response.status })
      return snapshot
    },
    structuralSharing: (previous, incoming) =>
      reconcileSnapshot(
        previous as LineupSnapshot | undefined,
        incoming as LineupSnapshot,
      ),
    refetchOnWindowFocus: (query) =>
      [401, 403].includes(query.state.error?.status ?? 0)
        ? false
        : live
          ? true
          : 'always',
    retry: (count, error) => ![401, 403].includes(error.status) && count < 1,
  })
}
