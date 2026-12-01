
'use client'

import {
  Film,
  Play,
  Square,
  LoaderCircle,
  ImageOff,
} from 'lucide-react'
import { useSyncExternalStore, useState } from 'react'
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

const motionQuery = '(prefers-reduced-motion: reduce)'

function subscribeToMotion(callback: () => void) {
  const query = window.matchMedia(motionQuery)

  query.addEventListener('change', callback)

  return () => query.removeEventListener('change', callback)
}

function getReducedMotion() {
  return window.matchMedia(motionQuery).matches
}

function getServerSnapshot() {
  return true
}

export function PlayerGif(props: Props) {
  const { media } = props

  return (
    <PlayerGifPreview
      key={media?.version ?? media?.src}
      {...props}
    />
  )
}

function PlayerGifPreview({ media, loading, error }: Props) {
  const reducedMotion = useSyncExternalStore(
    subscribeToMotion,
    getReducedMotion,
    getServerSnapshot,
  )

  const [playOverride, setPlayOverride] = useState<boolean>()
  const [failedSrc, setFailedSrc] = useState<string>()

  const failed = Boolean(media && failedSrc === media.src)
  const hasError = Boolean(error || failed)

  const playing = Boolean(
    media &&
    !hasError &&
    (playOverride ?? !reducedMotion),
  )

  return (
    <figure
      className="
        w-full min-w-0 overflow-hidden rounded-2xl
        border border-pink-200/15
        bg-[#1e1820]
      "
    >
      {/* Encabezado */}
      <figcaption
        className="
          flex flex-wrap items-center justify-between
          gap-3 border-b border-white/5
          px-3 py-3 sm:px-4
        "
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="
              grid size-10 shrink-0 place-items-center
              rounded-xl border border-pink-300/15
              bg-pink-300/10 text-pink-200
            "
          >
            <Film
              aria-hidden="true"
              className="size-5"
            />
          </div>

          <div className="min-w-0">
            <p className="text-sm font-semibold text-pink-100">
              GIF destacado
            </p>

            <p
              className="
                text-[9px] font-medium uppercase
                tracking-widest text-pink-200/45
              "
            >
              IPSUM · Player Highlights
            </p>
          </div>
        </div>

        {media && !hasError && (
          <Button
            type="button"
            variant="outline"
            className="
              min-h-11 gap-2 rounded-xl
              border-pink-200/20 bg-pink-300/5
              px-3 text-xs font-semibold text-pink-100
              hover:bg-pink-300/15
              focus-visible:ring-2
              focus-visible:ring-pink-200
              motion-reduce:transition-none
            "
            onClick={() => setPlayOverride(!playing)}
          >
            {playing ? (
              <Square
                aria-hidden="true"
                className="size-3.5"
              />
            ) : (
              <Play
                aria-hidden="true"
                className="size-3.5"
              />
            )}

            {playing ? 'Detener' : 'Reproducir'}
          </Button>
        )}
      </figcaption>

      {/* Contenido */}
      <div className="p-2 sm:p-3">
        {media && playing ? (
          <div
            className="
              relative flex h-[clamp(180px,40vw,340px)]
              w-full items-center justify-center
              overflow-hidden rounded-xl bg-[#100d13]
            "
          >
            <img
              src={media.src}
              alt={media.description}
              className="size-full object-contain"
              draggable={false}
              referrerPolicy="no-referrer"
              onError={() => setFailedSrc(media.src)}
            />
          </div>
        ) : (
          <div
            className="
              flex min-h-[150px] w-full flex-col
              items-center justify-center gap-3
              rounded-xl border border-dashed
              border-pink-200/15
              bg-[#100d13] px-4 py-6 text-center
            "
          >
            <div
              className="
                grid size-12 place-items-center
                rounded-full border border-pink-300/10
                bg-pink-300/5 text-pink-200/80
              "
            >
              {hasError ? (
                <ImageOff
                  aria-hidden="true"
                  className="size-6"
                />
              ) : loading ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="
                    size-6 animate-spin
                    motion-reduce:animate-none
                  "
                />
              ) : media ? (
                <Play
                  aria-hidden="true"
                  className="size-5"
                />
              ) : (
                <Film
                  aria-hidden="true"
                  className="size-6"
                />
              )}
            </div>

            <div role={hasError ? 'alert' : 'status'}>
              <p className="text-sm font-semibold text-pink-100">
                {hasError
                  ? 'GIF no disponible'
                  : loading
                    ? 'Cargando GIF…'
                    : media
                      ? 'Reproducción detenida'
                      : 'Sin GIF destacado'}
              </p>

              <p
                className="
                  mt-1 max-w-xs break-words
                  text-xs leading-relaxed text-zinc-400
                "
              >
                {error ??
                  (failed
                    ? 'No se pudo abrir la animación.'
                    : loading
                      ? 'Obteniendo la animación del jugador.'
                      : media
                        ? 'Pulsa reproducir para ver la animación.'
                        : 'Este jugador aún no ha añadido una animación.')}
              </p>
            </div>
          </div>
        )}
      </div>
    </figure>
  )
}
