
import { positionNames } from '@/modules/lineups/config/sports'
import type { ReactNode } from 'react'
import type { Player } from '../types/player'

export type PlayerCardProps = {
  player: Player
  variant?: 'profile' | 'pitch' | 'bench'
  position?: string
  selected?: boolean
}

type Props = PlayerCardProps & {
  render?: (
    className: string,
    label: string,
    content: ReactNode,
  ) => ReactNode
}

const cardSizes = {
  profile: 'h-48 w-36',
  pitch:
    'h-[clamp(91px,11.2vw,119px)] w-[clamp(67px,8.3vw,90px)] max-[760px]:h-[clamp(73px,19vw,97px)] max-[760px]:w-[clamp(52px,14vw,72px)]',
  bench: 'h-[68px] w-[54px]',
}

const typography = {
  profile: {
    number: 'text-3xl',
    position: 'text-xs',
    nickname: 'text-sm',
    name: 'text-[10px]',
  },
  pitch: {
    number: 'text-lg',
    position: 'text-[9px]',
    nickname: 'text-[10px]',
    name: 'text-[7px]',
  },
  bench: {
    number: 'text-xs',
    position: 'text-[7px]',
    nickname: 'text-[8px]',
    name: 'text-[6px]',
  },
}

export function PlayerCard({
  player,
  variant = 'profile',
  position,
  selected = false,
  render,
}: Props) {
  const compact = variant === 'bench'
  const styles = typography[variant]

  const nickname = player.nickname?.trim()
  const displayName =
    player.showNickname && nickname ? nickname : player.name

  const showRealName =
    !compact && displayName !== player.name

  const initials = player.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  const className = `
    relative isolate block select-none touch-none
    transition-[filter] duration-200
    focus-visible:outline-2
    focus-visible:outline-pink-300
    ${cardSizes[variant]}
    ${
      selected
        ? 'drop-shadow-[0_0_6px_#f9a8d4]'
        : 'hover:drop-shadow-[0_0_4px_#f9a8d4]'
    }
  `

  const label = [
    player.name,
    nickname ? `Apodo: ${nickname}` : '',
    `Número ${player.number}`,
    position
      ? `Posición: ${positionNames[position] || position}`
      : '',
  ]
    .filter(Boolean)
    .join(', ')

  const content = (
    <div
      className={`
        relative flex h-full w-full flex-col
        overflow-hidden bg-[#171218] p-[2px]
        [clip-path:polygon(0_9%,50%_0,100%_9%,100%_78%,50%_100%,0_78%)]
        ${selected ? 'bg-pink-100' : ''}
      `}
    >
      <div
        className="
          relative flex min-h-0 flex-1 flex-col
          overflow-hidden bg-gradient-to-br
          from-[#fbe0e9] via-[#f3a6c1] to-[#d879a0]
          [clip-path:polygon(0_9%,50%_0,100%_9%,100%_78%,50%_100%,0_78%)]
        "
      >
        {/* Fondo decorativo */}
        <span
          aria-hidden="true"
          className="
            pointer-events-none absolute inset-0
            bg-[repeating-linear-gradient(125deg,transparent_0px,transparent_10px,#ffffff25_10px,#ffffff25_17px)]
          "
        />

        {/* Número y posición */}
        <div
          className={`
            relative z-10 flex shrink-0
            items-center justify-between px-[10%]
            text-[#171218]
            ${compact ? 'pt-[12%]' : 'pt-[14%]'}
          `}
        >
          <span className={`font-black leading-none ${styles.number}`}>
            {player.number}
          </span>

          {!compact && position && (
            <span className={`font-bold ${styles.position}`}>
              {position}
            </span>
          )}
        </div>

        {/* Fotografía */}
        <div className="relative z-10 flex min-h-0 flex-1 items-end justify-center">
          {player.avatar ? (
            <img
              src={player.avatar}
              alt=""
              draggable={false}
              className="
                h-full w-[92%]
                object-contain object-bottom
              "
            />
          ) : (
            <div
              className="
                m-auto grid aspect-square w-[55%]
                place-items-center rounded-full
                border border-black/20
                bg-black/10 font-bold text-[#171218]
              "
              aria-hidden="true"
            >
              {initials}
            </div>
          )}
        </div>

        {/* Identidad del jugador */}
        <div
          className={`
            relative z-10 flex shrink-0 flex-col
            items-center border-t border-pink-200/60
            bg-[#171218] px-2 text-center
            ${compact ? 'h-[30%]' : 'h-[32%] pt-1'}
          `}
        >
          <span
            className={`
              w-full truncate font-black uppercase
              leading-tight text-white
              ${typography[variant].nickname}
            `}
          >
            {displayName}
          </span>

          {showRealName && (
            <span
              className={`
                w-full truncate font-medium
                leading-tight text-pink-200
                ${styles.name}
              `}
            >
              {player.name}
            </span>
          )}
        </div>
      </div>
    </div>
  )

  return render ? (
    render(className, label, content)
  ) : (
    <div className={className} role="img" aria-label={label}>
      {content}
    </div>
  )
}
