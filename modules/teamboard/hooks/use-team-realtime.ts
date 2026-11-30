import { useEffect, useState } from 'react'
import { useQueryClient, type QueryKey } from '@tanstack/react-query'
import type { RealtimeChannel, Session } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import { sportConfigs } from '@/modules/lineups/config/sports'
import { lineupsQueryKey, updateLineupKey } from '@/modules/lineups/queries'
import type {
  LineupSnapshot,
  SavedLineup,
  SportKey,
} from '@/modules/lineups/types/lineup'
import { playersQueryKey } from '@/modules/players/queries'
import { boardPerf } from '../performance'

type Connection = 'connecting' | 'live' | 'reconnecting' | 'offline' | 'pending'

const labels: Record<Connection, string> = {
  connecting: 'Conectando',
  live: 'En vivo',
  reconnecting: 'Reconectando',
  offline: 'Sin conexión',
  pending: 'Acceso colaborativo pendiente',
}

let channelWork = Promise.resolve()

export function useTeamRealtime() {
  const queryClient = useQueryClient()
  const [connection, setConnection] = useState<Connection>('connecting')

  useEffect(() => {
    const supabase = createClient()
    let active = true
    let channel: RealtimeChannel | undefined
    let session: Session | null = null
    let hasConnected = false
    let subscribedUser: string | undefined
    let rejoin: ReturnType<typeof setTimeout> | undefined
    const waitingVersions = new Map<SportKey, number>()

    function flushLineupEvents() {
      let needsRefresh = false
      const snapshot = queryClient.getQueryData<LineupSnapshot>(lineupsQueryKey)
      for (const [sport, version] of waitingVersions) {
        if ((snapshot?.lineups[sport].version ?? -1) >= version) {
          waitingVersions.delete(sport)
          continue
        }
        const pending = queryClient.getMutationCache().find({
          mutationKey: [...updateLineupKey, sport],
          exact: true,
          status: 'pending',
        })
        const base = (
          pending?.state.variables as { base: SavedLineup } | undefined
        )?.base
        // A commit can arrive over the socket before its PATCH response arrives.
        if (base && version === base.version + 1) continue
        waitingVersions.delete(sport)
        needsRefresh = true
      }
      if (needsRefresh) void refreshQuery(lineupsQueryKey)
    }

    const unsubscribeMutations = queryClient
      .getMutationCache()
      .subscribe((event) => {
        if (active && event.type === 'updated' && waitingVersions.size)
          flushLineupEvents()
      })

    async function refreshQuery(queryKey: QueryKey) {
      await queryClient.cancelQueries({ queryKey, exact: true })
      if (active) await queryClient.invalidateQueries({ queryKey, exact: true })
    }

    function refresh() {
      void refreshQuery(playersQueryKey)
      void refreshQuery(lineupsQueryKey)
    }

    async function removeChannel() {
      clearTimeout(rejoin)
      if (!channel) return
      const previous = channel
      channel = undefined
      subscribedUser = undefined
      await supabase.removeChannel(previous)
    }

    function reconcile(reconnect = false) {
      channelWork = channelWork
        .catch(() => {})
        .then(async () => {
          if (!active) return
          const member =
            session?.user.app_metadata.teamboard_member === true
              ? session.user.id
              : undefined
          if (!navigator.onLine || !member) {
            setConnection(navigator.onLine ? 'pending' : 'offline')
            await removeChannel()
            return
          }
          if (channel && subscribedUser === member && !reconnect) return
          await removeChannel()
          if (!active) return

          setConnection(hasConnected ? 'reconnecting' : 'connecting')
          await supabase.realtime.setAuth()
          if (!active || !navigator.onLine) return

          subscribedUser = member
          const next = supabase.channel('teamboard:changes', {
            config: { private: true },
          })
          channel = next
          next
            .on('broadcast', { event: 'players' }, () => {
              if (!active || channel !== next) return
              boardPerf('players.broadcast')
              void refreshQuery(playersQueryKey)
            })
            .on('broadcast', { event: 'lineups' }, ({ payload }) => {
              if (!active || channel !== next) return
              const { sport, version } = payload ?? {}
              if (
                typeof sport !== 'string' ||
                !Object.hasOwn(sportConfigs, sport) ||
                typeof version !== 'number' ||
                !Number.isInteger(version)
              ) {
                void refreshQuery(lineupsQueryKey)
                return
              }
              const key = sport as SportKey
              boardPerf('lineups.broadcast', { sport, version })
              waitingVersions.set(
                key,
                Math.max(waitingVersions.get(key) ?? -1, version),
              )
              flushLineupEvents()
            })
            .subscribe((status) => {
              if (!active || channel !== next) return
              boardPerf('realtime.status', { status })
              if (!navigator.onLine) {
                setConnection('offline')
              } else if (status === 'SUBSCRIBED') {
                hasConnected = true
                setConnection('live')
                refresh()
              } else {
                setConnection('reconnecting')
                if (status === 'CLOSED')
                  rejoin = setTimeout(() => reconcile(true), 2000)
              }
            })
        })
        .catch(() => {
          if (active)
            setConnection(navigator.onLine ? 'reconnecting' : 'offline')
        })
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      const previous = session?.user
      session = nextSession
      boardPerf('realtime.session', {
        member: session?.user.app_metadata.teamboard_member === true,
      })
      if (
        previous &&
        (previous.id !== session?.user.id ||
          previous.app_metadata.teamboard_member !==
            session?.user.app_metadata.teamboard_member)
      ) {
        waitingVersions.clear()
        void queryClient.resetQueries({
          queryKey: lineupsQueryKey,
          exact: true,
        })
        void queryClient.resetQueries({
          queryKey: playersQueryKey,
          exact: true,
        })
      }
      reconcile()
    })

    const online = () => {
      // The subscribed callback reconciles after the connection is restored.
      if (session?.user.app_metadata.teamboard_member !== true) refresh()
      reconcile(true)
    }
    const offline = () => {
      setConnection('offline')
      reconcile()
    }
    window.addEventListener('online', online)
    window.addEventListener('offline', offline)
    return () => {
      active = false
      subscription.unsubscribe()
      unsubscribeMutations()
      window.removeEventListener('online', online)
      window.removeEventListener('offline', offline)
      channelWork = channelWork.catch(() => {}).then(removeChannel)
    }
  }, [queryClient])

  return {
    label: labels[connection],
    live: connection === 'live',
  }
}
