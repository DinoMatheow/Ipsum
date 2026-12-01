
import { positionNames } from '@/modules/lineups/config/sports'
import type { ReactNode } from 'react'
import type { Player } from '../types/player'
import { PlayerAvatar } from './player-avatar'

export type PlayerCardProps = {
  player: Player
  variant?: 'profile' | 'pitch' | 'bench' | 'detail'
  position?: string
  selected?: boolean
}

type Props = PlayerCardProps & {
  render?: (
    className: string,
    label: string,
    content: ReactNode
  ) => ReactNode
}

export const pitchCardSize =
  'h-[clamp(91px,11.2vw,119px)] w-[clamp(67px,8.3vw,90px)] max-[760px]:h-[clamp(73px,19vw,97px)] max-[760px]:w-[clamp(52px,14vw,72px)]'

const cardSizes = {
  profile: 'aspect-[3/4] w-36 max-w-full',
  pitch: pitchCardSize,
  bench: 'h-[68px] w-[54px] shrink-0',
  detail: 'aspect-[3/4] w-full max-w-[280px]',
}

const typography = {
  profile: {
    number: 'text-2xl',
    position: 'text-xs',
    nickname: 'text-sm',
    name: 'text-[10px]',
    brand: 'text-[7px]',
  },
  pitch: {
    number: 'text-sm',
    position: 'text-[8px]',
    nickname: 'text-[10px]',
    name: 'text-[8px]',
    brand: 'text-[5px]',
  },
  bench: {
    number: 'text-xs',
    position: 'text-[7px]',
    nickname: 'text-[9px]',
    name: 'text-[6px]',
    brand: 'text-[5px]',
  },
  detail: {
    number: 'text-3xl sm:text-4xl',
    position: 'text-xs sm:text-sm',
    nickname: 'text-lg sm:text-2xl',
    name: 'text-sm',
    brand: 'text-[10px]',
  },
}

const cardShape =
  '[clip-path:polygon(50%_0,92%_8%,100%_15%,96%_74%,86%_85%,50%_100%,14%_85%,4%_74%,0_15%,8%_8%)]'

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

  const showRealName = !compact && displayName !== player.name

  const initials = player.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  const className = `
    relative isolate block select-none
    transition-[filter] duration-200
    focus-visible:outline-2
    focus-visible:outline-pink-300
    ${cardSizes[variant]}
    ${
      selected
        ? 'drop-shadow-[0_0_8px_#f9a8d4]'
        : 'hover:drop-shadow-[0_0_5px_#f9a8d4]'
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
        relative h-full w-full overflow-hidden
        ${cardShape}
        ${
          selected
            ? 'bg-gradient-to-br from-white via-pink-300 to-white'
            : 'bg-gradient-to-br from-white via-[#a65e83] to-[#211820]'
        }
      `}
    >
      <div
        className={`
          absolute inset-[2px] overflow-hidden
          ${cardShape}
          bg-gradient-to-br
          from-[#fff0f6]
          via-[#fac8dd]
          to-[#e49aba]
        `}
      >
        {/* Fondo luminoso */}
        <span
          aria-hidden="true"
          className="
            pointer-events-none absolute inset-0
            bg-[radial-gradient(ellipse_at_55%_30%,#ffffffaa_0%,transparent_65%)]
          "
        />

        {/* Líneas diagonales */}
        <span
          aria-hidden="true"
          className="
            pointer-events-none absolute inset-0
            bg-[repeating-linear-gradient(135deg,transparent_0px,transparent_18px,#ffffff40_18px,#ffffff40_20px)]
          "
        />

        {/* Panel geométrico izquierdo */}
        <span
          aria-hidden="true"
          className="
            pointer-events-none absolute
            -left-[35%] top-[12%]
            h-[70%] w-[85%]
            rotate-[35deg]
            border-r border-white/70
            bg-white/20
          "
        />

        {/* Panel geométrico derecho */}
        <span
          aria-hidden="true"
          className="
            pointer-events-none absolute
            -right-[30%] top-[20%]
            h-[70%] w-[65%]
            -rotate-[35deg]
            border-l border-white/60
            bg-[#d77da5]/20
          "
        />

        {/* Borde interior */}
        <span
          aria-hidden="true"
          className={`
            pointer-events-none absolute inset-[5px]
            border border-white/60
            ${cardShape}
          `}
        />

        {/* Fotografía protagonista */}
        <div
          className="
            pointer-events-none absolute
            inset-x-[10%] top-[15%] bottom-[24%]
            z-10 flex items-end justify-center
          "
        >
          <PlayerAvatar
            src={player.avatar}
            className="
              h-full w-full
              object-contain object-bottom
              drop-shadow-[0_2px_5px_#63274635]
            "
            fallback={
              <div
                aria-hidden="true"
                className={`
                  m-auto grid aspect-square w-[55%]
                  place-items-center rounded-full
                  border border-white/60
                  bg-white/25 font-black text-[#713b55]
                  ${styles.number}
                `}
              >
                {initials}
              </div>
            }
          />
        </div>

        {/* Número y posición superpuestos */}
        <div
          className="
            pointer-events-none absolute left-[10%] top-[15%] z-20
            flex flex-col items-start
            text-[#211820]
            [text-shadow:0_1px_3px_#ffffffcc]
          "
        >
          <span
            className={`
              font-black leading-none tracking-tighter
              ${styles.number}
            `}
          >
            {player.number}
          </span>

          {!compact && position && (
            <span
              className={`
                mt-0.5 font-extrabold uppercase leading-none
                ${styles.position}
              `}
            >
              {position}
            </span>
          )}
        </div>

        {/* Transición inferior */}
        <span
          aria-hidden="true"
          className="
            pointer-events-none absolute
            inset-x-0 bottom-0 z-10 h-[38%]
            bg-[linear-gradient(to_bottom,transparent_0%,#211820_53%,#171218_100%)]
          "
        />

        {/* Identidad del jugador */}
        <div
          className="
            pointer-events-none absolute inset-x-[14%] bottom-[16%] z-20
            flex flex-col items-center
            text-center [text-shadow:0_1px_3px_#211820]
          "
        >
          <span
            className={`
              w-full truncate
              font-black uppercase leading-tight
              tracking-tight text-white
              ${styles.nickname}
            `}
          >
            {displayName}
          </span>

          {showRealName && (
            <span
              className={`
                w-full truncate
                font-medium leading-tight
                text-pink-200
                ${styles.name}
              `}
            >
              {player.name}
            </span>
          )}

          {!compact && variant !== 'pitch' && (
            <>
              <span
                aria-hidden="true"
                className="
                  mt-1 mb-0.5 h-px w-[42%]
                  bg-gradient-to-r
                  from-transparent via-pink-200
                  to-transparent
                "
              />

              <span
                className={`
                  font-bold tracking-[0.25em]
                  text-pink-100/85
                  ${styles.brand}
                `}
              >
                IPSUM
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  )

  return render ? (
    render(className, label, content)
  ) : (
    <div
      className={className}
      role="img"
      aria-label={label}
    >
      {content}
    </div>
  )
}
