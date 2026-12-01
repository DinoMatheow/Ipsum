export const gifBucket = 'player-gifs'
export const gifMaxBytes = 3 * 1024 * 1024
export const gifLifetimeSeconds = 300
export const gifRefreshIntervalMs = (gifLifetimeSeconds - 60) * 1000

export type PlayerGifResponse = {
  url: string | null
  version: string | null
}
