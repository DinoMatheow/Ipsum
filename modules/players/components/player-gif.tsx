'use client'

import { Film, Play, Square } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'

export type PlayerGifMedia = {
  src: string
  version?: string
  description: string
}

type Props = {
  media?: PlayerGifMedia
  loading?: boolean
  error?: string
}

export function PlayerGif(props: Props) {
  const { media } = props
  return <PlayerGifPreview key={media?.version ?? media?.src} {...props} />
}

function PlayerGifPreview({ media, loading, error }: Props) {
  const [playingSrc, setPlayingSrc] = useState<string>()
  const [failedSrc, setFailedSrc] = useState<string>()
  const failed = Boolean(media && failedSrc === media.src)

  return (
    <figure className="min-w-0 overflow-hidden rounded-xl bg-linear-to-br from-[#ffeaf3]/60 via-[#bd658c]/35 to-[#74304f]/45 p-px">
      <div className="overflow-hidden rounded-[11px] bg-[#171419]">
        <div className="relative grid aspect-video max-h-52 place-items-center overflow-hidden bg-[#100d13]">
          {media && playingSrc ? (
            <img
              src={playingSrc}
              alt={media.description}
              className="absolute inset-0 size-full object-contain"
              draggable={false}
              referrerPolicy="no-referrer"
              onError={() => {
                setFailedSrc(playingSrc)
                setPlayingSrc(undefined)
              }}
            />
          ) : (
            <div className="grid justify-items-center gap-2 px-3 text-center text-xs text-zinc-300">
              <Film aria-hidden="true" className="size-6 text-pink-200" />
              <p role={failed || error ? 'alert' : 'status'}>
                {error ??
                  (failed
                    ? 'No se pudo abrir el GIF.'
                    : loading
                      ? 'Cargando GIF…'
                      : media
                        ? 'Listo para reproducir'
                        : 'Aún no hay un GIF destacado.')}
              </p>
            </div>
          )}
        </div>
        <figcaption className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-pink-100">GIF destacado</p>
          </div>
          {media && !failed && (
            <Button
              type="button"
              variant="outline"
              className="min-h-11 border-pink-200/25 bg-pink-300/10 text-pink-100 hover:bg-pink-300/20 focus-visible:ring-2 focus-visible:ring-pink-200 motion-reduce:transition-none motion-reduce:active:translate-y-0"
              onClick={() =>
                setPlayingSrc((current) => (current ? undefined : media.src))
              }
            >
              {playingSrc ? (
                <Square aria-hidden="true" />
              ) : (
                <Play aria-hidden="true" />
              )}
              {playingSrc ? 'Detener' : 'Reproducir GIF'}
            </Button>
          )}
        </figcaption>
      </div>
    </figure>
  )
}
