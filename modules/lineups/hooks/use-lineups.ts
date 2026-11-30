import { lineupUrl } from '../identity'
import { boardTimer } from '@/modules/teamboard/performance'
import { useQuery } from '@tanstack/react-query'
import {
  LineupRequestError,
  lineupQueryKey,
  reconcileSnapshot,
} from '../queries'
import type { LineupIdentity, LineupSnapshot } from '../types/lineup'

export function useLineupQuery(
  identity: LineupIdentity,
  live: boolean,
  enabled: boolean,
) {
  return useQuery<LineupSnapshot, LineupRequestError>({
    queryKey: lineupQueryKey(identity),
    enabled,
    queryFn: async ({ signal }) => {
      const get = boardTimer('lineups.get.browser')
      const response = await fetch(lineupUrl(identity), {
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
      get({
        ...identity,
        version: snapshot.lineup.version,
        status: response.status,
      })
      return snapshot
    },
    structuralSharing: (previous, incoming) =>
      reconcileSnapshot(
        previous as LineupSnapshot | undefined,
        incoming as LineupSnapshot,
      ),
    refetchOnWindowFocus: (query) =>
      [401, 403, 404].includes(query.state.error?.status ?? 0)
        ? false
        : live
          ? true
          : 'always',
    retry: (count, error) =>
      ![401, 403, 404].includes(error.status) && count < 1,
  })
}
