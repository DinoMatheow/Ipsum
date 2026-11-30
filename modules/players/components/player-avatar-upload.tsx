import { LoaderCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  avatarAccessMessage,
  avatarMaxBytes,
  avatarMimeTypes,
} from '../avatar-settings'
import type { Player } from '../types/player'
import { PlayerAvatar } from './player-avatar'

const actionClass =
  'rounded border border-[#49404a] px-2 py-1.5 font-bold text-foreground disabled:cursor-not-allowed disabled:opacity-50'

export function PlayerAvatarUpload({
  player,
  busy,
  isUploading,
  error,
  onReset,
  onUpload,
}: {
  player: Player
  busy: boolean
  isUploading: boolean
  error?: string
  onReset: () => void
  onUpload: (file: File) => Promise<boolean>
}) {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [selectionError, setSelectionError] = useState('')
  const [uploaded, setUploaded] = useState(false)

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function selectFile(next: File | null) {
    setFile(null)
    setPreview('')
    setSelectionError('')
    setUploaded(false)
    onReset()
    if (!next) return
    if (!next.size || next.size > avatarMaxBytes) {
      setSelectionError('Selecciona una fotografía de hasta 2 MB.')
    } else if (next.type && !avatarMimeTypes.includes(next.type)) {
      setSelectionError('Selecciona una imagen PNG, JPEG o WebP.')
    } else {
      setFile(next)
    }
  }

  async function upload() {
    if (!file || busy || !player.canUploadAvatar) return
    if (await onUpload(file)) {
      setFile(null)
      setPreview('')
      setUploaded(true)
    }
  }

  const fallback = (
    <span className="grid size-12 place-items-center rounded-full bg-primary/15 text-xs font-bold text-primary">
      {player.name.slice(0, 2).toUpperCase()}
    </span>
  )

  return (
    <fieldset
      className="space-y-2 rounded-md border border-[#413a43] px-2.5 py-2 text-[10px] text-[#ded8e0]"
      disabled={busy}
    >
      <legend className="px-1 text-[9px] text-[#d0c9d2]">Fotografía</legend>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <PlayerAvatar
            src={player.avatar}
            fallback={fallback}
            className="size-12 rounded-full border border-[#66505b] object-cover"
          />
          <span>{player.avatar ? 'Actual' : 'Sin fotografía'}</span>
        </div>
        {file && (
          <div className="flex items-center gap-2">
            <PlayerAvatar
              src={preview}
              fallback={fallback}
              className="size-12 rounded border border-[#66505b] object-contain"
            />
            <span>Vista previa</span>
          </div>
        )}
      </div>
      <label className="flex flex-col gap-1">
        Seleccionar fotografía
        <input
          type="file"
          accept={avatarMimeTypes.join(',')}
          aria-describedby="avatar-formats"
          className="w-full min-w-0 rounded border border-[#48414a] bg-[#141419] text-foreground file:mr-2 file:bg-primary/15 file:px-2 file:py-1.5 file:text-primary"
          onChange={(event) => {
            selectFile(event.currentTarget.files?.[0] ?? null)
            event.currentTarget.value = ''
          }}
        />
      </label>
      <p id="avatar-formats">PNG, JPEG o WebP · hasta 2 MB</p>
      {!player.canUploadAvatar && <p>{avatarAccessMessage}</p>}
      {(selectionError || error) && (
        <p role="alert" className="text-primary">
          {selectionError || error}
        </p>
      )}
      {uploaded && <p role="status">Fotografía guardada.</p>}
      {file && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={actionClass}
            onClick={() => selectFile(null)}
          >
            Cancelar selección
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded bg-primary px-2 py-1.5 font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!player.canUploadAvatar}
            onClick={() => void upload()}
          >
            {isUploading && (
              <LoaderCircle
                size={12}
                className="motion-safe:animate-spin"
                aria-hidden="true"
              />
            )}
            {isUploading ? 'Subiendo…' : 'Subir fotografía'}
          </button>
        </div>
      )}
    </fieldset>
  )
}
