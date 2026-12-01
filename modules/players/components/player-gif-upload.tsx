'use client'

import { ImagePlus, Trash2 } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { PlayerGif } from './player-gif'
import { gifMaxBytes } from '../gif-settings'
import { usePlayerGif, useSavePlayerGif } from '../hooks/use-player-gif'

export function PlayerGifUpload({
  playerId,
  disabled,
}: {
  playerId: string
  disabled: boolean
}) {
  const gif = usePlayerGif(playerId)
  const save = useSavePlayerGif(playerId)
  const selectButton = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const selection = useRef(0)
  const hintId = useId()
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(
    null,
  )
  const [error, setError] = useState('')
  const media = file
    ? preview?.file === file
      ? { src: preview.url, description: 'Vista previa del GIF seleccionado' }
      : undefined
    : !gif.isError && gif.data?.url
      ? {
          src: gif.data.url,
          version: gif.data.version ?? undefined,
          description: 'GIF destacado del jugador',
        }
      : undefined

  useEffect(() => {
    return () => {
      selection.current += 1
    }
  }, [])

  useEffect(() => {
    if (!file) return

    const url = URL.createObjectURL(file)
    setPreview({ file, url })
    return () => URL.revokeObjectURL(url)
  }, [file])

  async function selectFile(next: File) {
    const request = ++selection.current
    setError('')
    save.reset()
    if (next.size > gifMaxBytes) {
      setError('El GIF debe pesar como máximo 3 MiB.')
      return
    }

    try {
      const bytes = await next.slice(0, 6).arrayBuffer()
      if (request !== selection.current) return

      const signature = new TextDecoder().decode(bytes)
      if (signature !== 'GIF87a' && signature !== 'GIF89a') {
        setError('Selecciona un archivo GIF válido.')
        return
      }

      setFile(next)
      await save.mutateAsync(next).catch(() => {})
      if (request === selection.current) {
        setFile(null)
        setPreview(null)
      }
    } catch {
      if (request === selection.current) setError('No se pudo leer el archivo.')
    }
  }

  function removeGif() {
    selection.current += 1
    setFile(null)
    setError('')
    save.mutate(null, {
      onSettled: () =>
        requestAnimationFrame(() => selectButton.current?.focus()),
    })
  }

  return (
    <fieldset
      className="min-w-0 space-y-3 rounded-xl border border-pink-200/15 bg-[#1e1820] p-3"
      disabled={disabled}
      aria-describedby={hintId}
    >
      <legend className="px-1 text-xs font-semibold text-pink-200">
        Personalizar GIF
      </legend>
      <p id={hintId} className="text-xs leading-relaxed text-zinc-300">
        El GIF se guarda al seleccionarlo. Puedes reemplazarlo o eliminarlo
        aquí.
      </p>
      <PlayerGif
        media={media}
        loading={!file && gif.isPending}
        error={!file ? gif.error?.message : undefined}
      />
      {save.isPending && (
        <p role="status" className="text-xs text-zinc-300">
          {file ? 'Guardando GIF…' : 'Eliminando GIF…'}
        </p>
      )}
      {file && (
        <p className="text-xs wrap-anywhere text-zinc-300">{file.name}</p>
      )}
      <div className="flex flex-wrap gap-2">
        <input
          ref={input}
          type="file"
          accept="image/gif,.gif"
          disabled={save.isPending}
          className="hidden"
          onChange={(event) => {
            const next = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (next) void selectFile(next)
          }}
        />
        <Button
          type="button"
          disabled={save.isPending}
          className="min-h-11 max-w-full whitespace-normal focus-visible:ring-2 focus-visible:ring-pink-200 motion-reduce:transition-none motion-reduce:active:translate-y-0"
          ref={selectButton}
          onClick={() => input.current?.click()}
        >
          <ImagePlus aria-hidden="true" />
          {file || media ? 'Reemplazar GIF' : 'Seleccionar GIF'}
        </Button>
        {(file || media) && (
          <Button
            type="button"
            disabled={save.isPending}
            variant="outline"
            className="min-h-11 max-w-full border-pink-200/25 bg-transparent whitespace-normal text-pink-100 hover:bg-pink-300/10 focus-visible:ring-2 focus-visible:ring-pink-200 motion-reduce:transition-none motion-reduce:active:translate-y-0"
            onClick={removeGif}
          >
            <Trash2 aria-hidden="true" />
            Eliminar GIF
          </Button>
        )}
      </div>
      {(error || save.error) && (
        <p role="alert" className="text-xs text-pink-200">
          {error || save.error?.message}
        </p>
      )}
    </fieldset>
  )
}
