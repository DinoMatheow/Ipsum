import {
  useMutation,
  useMutationState,
  useQueryClient,
} from '@tanstack/react-query'
import { boardPerf, boardTimer } from '@/modules/teamboard/performance'
import { serializeDraft } from '../draft'
import { lineupUrl } from '../identity'
import {
  reconcileSnapshot,
  LineupRequestError,
  lineupQueryKey,
  updateLineupKey,
} from '../queries'
import type {
  LineupDraft,
  LineupSnapshot,
  SavedLineup,
  LineupIdentity,
} from '../types/lineup'

type UpdateLineup = { base: SavedLineup; draft: LineupDraft }

export function useUpdateLineup(identity: LineupIdentity) {
  const queryClient = useQueryClient()
  const mutationKey = updateLineupKey(identity)
  const filters = { mutationKey, exact: true } as const
  const latest = useMutationState({ filters }).at(-1)
  const pending =
    latest?.status === 'pending'
      ? (latest.variables as UpdateLineup)
      : undefined

  function cache(saved: SavedLineup) {
    queryClient.setQueryData<LineupSnapshot>(
      lineupQueryKey(saved),
      (snapshot) =>
        snapshot && reconcileSnapshot(snapshot, { ...snapshot, lineup: saved }),
    )
  }

  const mutation = useMutation({
    mutationKey,
    retry: false,
    networkMode: 'always',
    mutationFn: async ({ base, draft }: UpdateLineup): Promise<SavedLineup> => {
      const { sport, mode, formation } = base
      if (
        queryClient.getQueryData<LineupSnapshot>(lineupQueryKey(base))?.lineup
          .version !== base.version
      ) {
        boardPerf('lineups.conflict.local', {
          sport,
          mode,
          formation,
          baseVersion: base.version,
        })
        throw new LineupRequestError(
          'La alineación cambió. Revisa la versión actual antes de editar.',
          409,
        )
      }
      try {
        const patch = boardTimer('lineups.patch.browser')
        const response = await fetch(lineupUrl(base, true), {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            placements: serializeDraft(draft),
            version: base.version,
          }),
        })
        const body = await response.json()
        patch({
          sport,
          mode,
          formation,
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
    onSettled: (_saved, error, { base }) => {
      // A network or server error can arrive after the database has committed.
      if (error instanceof LineupRequestError && error.status >= 500) {
        void queryClient.invalidateQueries({
          queryKey: lineupQueryKey(base),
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
      boardPerf('lineups.interaction', {
        sport: base.sport,
        mode: base.mode,
        formation: base.formation,
        baseVersion: base.version,
      })
      mutation.mutate({ base, draft })
      return true
    },
  }
}
