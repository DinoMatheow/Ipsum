import {
  useMutation,
  useMutationState,
  useQueryClient,
} from '@tanstack/react-query'
import { boardPerf, boardTimer } from '@/modules/teamboard/performance'
import { serializeDraft } from '../draft'
import {
  keepLatest,
  LineupRequestError,
  lineupsQueryKey,
  updateLineupKey,
} from '../queries'
import type {
  LineupDraft,
  LineupSnapshot,
  SavedLineup,
  SportKey,
} from '../types/lineup'

type UpdateLineup = { base: SavedLineup; draft: LineupDraft }

export function useUpdateLineup(sport: SportKey) {
  const queryClient = useQueryClient()
  const mutationKey = [...updateLineupKey, sport]
  const filters = { mutationKey, exact: true } as const
  const latest = useMutationState({ filters }).at(-1)
  const pending =
    latest?.status === 'pending'
      ? (latest.variables as UpdateLineup)
      : undefined

  function cache(saved: SavedLineup) {
    queryClient.setQueryData<LineupSnapshot>(
      lineupsQueryKey,
      (snapshot) =>
        snapshot && {
          ...snapshot,
          lineups: {
            ...snapshot.lineups,
            [saved.sport]: keepLatest(snapshot.lineups[saved.sport], saved),
          },
        },
    )
  }

  const mutation = useMutation({
    mutationKey,
    retry: false,
    networkMode: 'always',
    mutationFn: async ({ base, draft }: UpdateLineup): Promise<SavedLineup> => {
      if (
        queryClient.getQueryData<LineupSnapshot>(lineupsQueryKey)?.lineups[
          base.sport
        ].version !== base.version
      ) {
        boardPerf('lineups.conflict.local', {
          sport: base.sport,
          baseVersion: base.version,
        })
        throw new LineupRequestError(
          'La alineación cambió. Revisa la versión actual antes de editar.',
          409,
        )
      }
      try {
        const patch = boardTimer('lineups.patch.browser')
        const response = await fetch(`/api/lineups/${base.sport}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...serializeDraft(draft),
            version: base.version,
          }),
        })
        const body = await response.json()
        patch({
          sport: base.sport,
          baseVersion: base.version,
          status: response.status,
        })
        if (!response.ok) {
          throw new LineupRequestError(
            body.message,
            response.status,
            body.current,
          )
        }
        return body
      } catch (error) {
        if (error instanceof LineupRequestError) throw error
        throw new LineupRequestError(
          'No se pudo confirmar el guardado. Revisa la alineación actual.',
          503,
        )
      }
    },
    onSuccess: cache,
    onError: (error) => {
      if (error instanceof LineupRequestError && error.current)
        cache(error.current)
    },
    onSettled: (_saved, error) => {
      // A network or server error can arrive after the database has committed.
      if (error instanceof LineupRequestError && error.status >= 500) {
        void queryClient.invalidateQueries({
          queryKey: lineupsQueryKey,
          exact: true,
        })
      }
    },
  })

  return {
    pending,
    error: latest?.error instanceof Error ? latest.error : null,
    submit(base: SavedLineup, draft: LineupDraft) {
      if (queryClient.isMutating(filters)) return false
      boardPerf('lineups.interaction', { sport, baseVersion: base.version })
      mutation.mutate({ base, draft })
      return true
    },
  }
}
