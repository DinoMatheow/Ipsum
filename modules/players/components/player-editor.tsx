import { positionNames, sports } from '@/modules/lineups/config/sports'
import { descriptionMaxLength, nicknameMaxLength } from '../profile-settings'
import type { Player, UpdatePlayer } from '../types/player'
import { LoaderCircle, Lock, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { PlayerGifUpload } from './player-gif-upload'
const editorLabel = 'flex flex-col gap-[5px] text-[10px] text-[#ded8e0]'
const editorInput =
  'h-[35px] w-full rounded-[5px] border border-[#48414a] bg-[#141419] px-[9px] text-[11px] text-foreground focus-visible:outline-primary'
const editorGroup =
  'flex flex-wrap gap-2.5 rounded-md border border-[#413a43] px-2.5 py-[9px]'
const editorLegend = 'px-1 text-[9px] text-[#d0c9d2]'

export function PlayerEditor({
  player,
  isSaving,
  avatarUpload,
  isUploadingAvatar,
  error,
  disabledReason,
  onCancel,
  onSave,
}: {
  player: Player
  isSaving: boolean
  avatarUpload: ReactNode
  isUploadingAvatar: boolean
  error?: string
  disabledReason?: string
  onCancel: () => void
  onSave: (draft: UpdatePlayer) => void
}) {
  const busy = isSaving || isUploadingAvatar
  const playerSports = sports.filter(({ key }) => player.sports.includes(key))
  const [draft, setDraft] = useState<UpdatePlayer>(() => ({
    nickname: player.nickname,
    description: player.description,
    showNickname: player.showNickname,
    preferred: Object.fromEntries(
      playerSports.flatMap(({ key, positionNames }) => {
        const position = player.preferred[key]
        return position && Object.hasOwn(positionNames, position)
          ? [[key, position]]
          : []
      }),
    ),
  }))
  const patch = (updates: Partial<UpdatePlayer>) =>
    setDraft((current) => ({ ...current, ...updates }))
  return (
    <form
      className="player-dialog flex max-h-[90vh] flex-col gap-[11px] overflow-y-auto max-[760px]:max-h-[88vh]"
      role="dialog"
      aria-modal="true"
      aria-busy={busy}
      aria-labelledby="editor-title"
      onClick={(event) => event.stopPropagation()}
      onSubmit={(event) => {
        event.preventDefault()
        if (busy || disabledReason) return
        if (
          draft.nickname.length > nicknameMaxLength ||
          draft.description.length > descriptionMaxLength
        )
          return
        onSave(draft)
      }}
    >
      <button
        type="button"
        className="absolute top-3 right-3 cursor-pointer text-[#ded8e0]"
        disabled={busy}
        onClick={onCancel}
        aria-label="Cerrar"
      >
        <X size={18} />
      </button>
      <span className="section-kicker">PERFIL EDITABLE</span>
      <h2 id="editor-title" className="text-[19px]">
        Editar jugador
      </h2>
      <div className="grid grid-cols-[1fr_80px] gap-2.5">
        <label className={editorLabel}>
          <span className="flex items-center gap-1">
            <Lock size={11} aria-hidden="true" /> Nombre real
          </span>
          <input className={editorInput} value={player.name} readOnly />
        </label>
        <label className={editorLabel}>
          <span className="flex items-center gap-1">
            <Lock size={11} aria-hidden="true" /> Número
          </span>
          <input className={editorInput} value={player.number} readOnly />
        </label>
      </div>
      {avatarUpload}
      <PlayerGifUpload playerId={player.id} disabled={busy || Boolean(disabledReason)} />
      <label className={editorLabel}>
        Apodo opcional
        <input
          className={editorInput}
          maxLength={nicknameMaxLength}
          disabled={busy}
          value={draft.nickname}
          onChange={(event) => patch({ nickname: event.target.value })}
        />
      </label>
      <label className={editorLabel}>
        <span className="flex justify-between gap-2">
          Descripción
          <span id="description-length" className="tabular-nums">
            {draft.description.length}/{descriptionMaxLength}
          </span>
        </span>
        <textarea
          className={`${editorInput} h-auto min-h-16 resize-y py-2`}
          maxLength={descriptionMaxLength}
          aria-describedby="description-length"
          disabled={busy}
          value={draft.description}
          onChange={(event) => patch({ description: event.target.value })}
        />
      </label>
      <fieldset className={editorGroup} disabled={busy}>
        <legend className={editorLegend}>Mostrar en la tarjeta</legend>
        <label className="flex items-center gap-[5px] text-[10px] text-[#eee8ef]">
          <input
            type="radio"
            name="displayName"
            checked={draft.showNickname}
            onChange={() => patch({ showNickname: true })}
          />{' '}
          Apodo
        </label>
        <label className="flex items-center gap-[5px] text-[10px] text-[#eee8ef]">
          <input
            type="radio"
            name="displayName"
            checked={!draft.showNickname}
            onChange={() => patch({ showNickname: false })}
          />{' '}
          Nombre real
        </label>
      </fieldset>
      <fieldset className={editorGroup} disabled={busy}>
        <legend className={editorLegend}>
          Deportes y posiciones preferidas
        </legend>
        {playerSports.length === 0 && (
          <p className={editorLabel}>Sin deportes asignados</p>
        )}
        {playerSports.map((item) => (
          <label
            className="flex w-full items-center justify-between gap-3 text-[10px] text-[#eee8ef] [&_select]:max-w-[190px] max-[760px]:[&_select]:max-w-[155px]"
            key={item.key}
          >
            {item.name}
            <select
              className={editorInput}
              aria-label={`Posición preferida en ${item.name}`}
              value={draft.preferred[item.key] || ''}
              onChange={(event) =>
                patch({
                  preferred: {
                    ...draft.preferred,
                    [item.key]: event.target.value || undefined,
                  },
                })
              }
            >
              <option value="">Sin preferencia</option>
              {Object.keys(item.positionNames).map((position) => (
                <option key={position} value={position}>
                  {positionNames[position]}
                </option>
              ))}
            </select>
          </label>
        ))}
      </fieldset>
      {disabledReason && (
        <p id="player-save-status" className={editorLabel}>
          {disabledReason}
        </p>
      )}
      {error && (
        <p role="alert" className="text-[11px] text-primary">
          {error}
        </p>
      )}
      <div className="mt-[3px] flex flex-wrap gap-2 empty:hidden max-[760px]:[&>*]:min-w-[130px]">
        <button
          type="button"
          className="flex h-[38px] flex-1 cursor-pointer items-center justify-center gap-[7px] rounded-[5px] border border-[#49404a] text-[11px] font-bold text-foreground"
          disabled={busy}
          onClick={onCancel}
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={busy || Boolean(disabledReason)}
          aria-describedby={disabledReason ? 'player-save-status' : undefined}
          className="flex h-[38px] flex-1 cursor-pointer items-center justify-center gap-[7px] rounded-[5px] bg-primary text-[11px] font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSaving && (
            <LoaderCircle
              size={14}
              className="motion-safe:animate-spin"
              aria-hidden="true"
            />
          )}
          {isSaving ? 'Guardando perfil…' : 'Guardar perfil'}
        </button>
      </div>
    </form>
  )
}
