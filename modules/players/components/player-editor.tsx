import { positionNames, sports } from '@/modules/lineups/config/sports'
import type { Player } from '@/modules/players/types/player'
import { X } from 'lucide-react'
import { useState } from 'react'
const editorLabel = 'flex flex-col gap-[5px] text-[10px] text-[#ded8e0]'
const editorInput =
  'h-[35px] w-full rounded-[5px] border border-[#48414a] bg-[#141419] px-[9px] text-[11px] text-foreground focus-visible:outline-primary'
const editorGroup =
  'flex flex-wrap gap-2.5 rounded-md border border-[#413a43] px-2.5 py-[9px]'
const editorLegend = 'px-1 text-[9px] text-[#d0c9d2]'

export function PlayerEditor({
  player,
  onCancel,
  onSave,
}: {
  player: Player
  onCancel: () => void
  onSave: (player: Player) => void
}) {
  const [draft, setDraft] = useState<Player>(player)
  const patch = (updates: Partial<Player>) =>
    setDraft((current) => ({ ...current, ...updates }))
  return (
    <form
      className="player-dialog flex max-h-[90vh] flex-col gap-[11px] overflow-y-auto max-[760px]:max-h-[88vh]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-title"
      onClick={(event) => event.stopPropagation()}
      onSubmit={(event) => {
        event.preventDefault()
        onSave(draft)
      }}
    >
      <button
        type="button"
        className="absolute top-3 right-3 cursor-pointer text-[#ded8e0]"
        onClick={onCancel}
        aria-label="Cerrar"
      >
        <X size={18} />
      </button>
      <span className="section-kicker">PERFIL EDITABLE</span>
      <h2 id="editor-title" className="text-[19px]">
        Editar jugador
      </h2>
      <label className={editorLabel}>
        Nombre real
        <input
          className={editorInput}
          required
          value={draft.name}
          onChange={(event) => patch({ name: event.target.value })}
        />
      </label>
      <label className={editorLabel}>
        Apodo opcional
        <input
          className={editorInput}
          value={draft.nickname}
          onChange={(event) => patch({ nickname: event.target.value })}
        />
      </label>
      <div className="grid grid-cols-2 gap-2.5">
        <label className={editorLabel}>
          Número
          <input
            className={editorInput}
            type="number"
            min="0"
            max="99"
            value={draft.number}
            onChange={(event) => patch({ number: Number(event.target.value) })}
          />
        </label>
        <label className={editorLabel}>
          Género
          <select
            className={editorInput}
            value={draft.gender}
            onChange={(event) =>
              patch({ gender: event.target.value as Player['gender'] })
            }
          >
            <option value="female">Femenino</option>
            <option value="male">Masculino</option>
            <option value="other">Otro</option>
          </select>
        </label>
      </div>
      <label className={editorLabel}>
        Fotografía (URL)
        <input
          className={editorInput}
          type="url"
          placeholder="https://..."
          value={draft.avatar}
          onChange={(event) => patch({ avatar: event.target.value })}
        />
      </label>
      <fieldset className={editorGroup}>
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
      <fieldset className={editorGroup}>
        <legend className={editorLegend}>
          Deportes y posiciones preferidas
        </legend>
        {sports.map((item) => (
          <div
            className="flex w-full items-center justify-between gap-3 [&_select]:max-w-[190px] max-[760px]:[&_select]:max-w-[155px] [&_select:disabled]:opacity-45"
            key={item.key}
          >
            <label className="flex items-center gap-[5px] text-[10px] text-[#eee8ef]">
              <input
                type="checkbox"
                checked={draft.sports.includes(item.key)}
                onChange={(event) =>
                  patch({
                    sports: event.target.checked
                      ? [...draft.sports, item.key]
                      : draft.sports.filter((key) => key !== item.key),
                    preferred: event.target.checked
                      ? draft.preferred
                      : { ...draft.preferred, [item.key]: undefined },
                  })
                }
              />
              {item.name}
            </label>
            <select
              className={editorInput}
              aria-label={`Posición preferida en ${item.name}`}
              disabled={!draft.sports.includes(item.key)}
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
              {item.positions.map((position) => (
                <option key={position} value={position}>
                  {positionNames[position]}
                </option>
              ))}
            </select>
          </div>
        ))}
      </fieldset>
      <div className="mt-[3px] flex flex-wrap gap-2 empty:hidden max-[760px]:[&>*]:min-w-[130px]">
        <button
          type="button"
          className="flex h-[38px] flex-1 cursor-pointer items-center justify-center gap-[7px] rounded-[5px] border border-[#49404a] text-[11px] font-bold text-foreground"
          onClick={onCancel}
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="flex h-[38px] flex-1 cursor-pointer items-center justify-center gap-[7px] rounded-[5px] bg-primary text-[11px] font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          Guardar perfil
        </button>
      </div>
    </form>
  )
}
