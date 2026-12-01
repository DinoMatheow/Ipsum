
import { positionNames } from '@/modules/lineups/config/sports'
import { useId, type ReactNode } from 'react'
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
    logo: 'text-lg',
  },
  pitch: {
    number: 'text-sm',
    position: 'text-[8px]',
    nickname: 'text-[10px]',
    name: 'text-[8px]',
    brand: 'text-[5px]',
    logo: 'text-[11px]',
  },
  bench: {
    number: 'text-xs',
    position: 'text-[7px]',
    nickname: 'text-[8px]',
    name: 'text-[6px]',
    brand: 'text-[5px]',
    logo: 'text-[8px]',
  },
  detail: {
    number: 'text-4xl sm:text-5xl',
    position: 'text-sm sm:text-base',
    nickname: 'text-lg sm:text-2xl',
    name: 'text-sm',
    brand: 'text-[10px]',
    logo: 'text-3xl',
  },
}

// Silueta curva adaptable a cualquier tamaño.
const cardPath = `
  M 0.01 0.126
  C 0.09 0.126 0.13 0.085 0.13 0.052
  Q 0.5 -0.032 0.87 0.052
  C 0.87 0.085 0.91 0.126 0.99 0.126
  L 0.99 0.82
  Q 0.99 0.872 0.92 0.895
  Q 0.65 0.95 0.5 0.995
  Q 0.35 0.95 0.08 0.895
  Q 0.01 0.872 0.01 0.82
  Z
`

export function PlayerCard({
  player,
  variant = 'profile',
  position,
  selected = false,
  render,
}: Props) {
  const shapeId = `ipsum-card-${useId()}`
  const compact = variant === 'bench'
  const expanded = variant === 'profile' || variant === 'detail'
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
    <>
      {/* Marco SVG */}
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        className="pointer-events-none absolute"
      >
        <defs>
          <clipPath
            id={shapeId}
            clipPathUnits="objectBoundingBox"
          >
            <path d={cardPath} />
          </clipPath>
        </defs>
      </svg>

      {/* Marco exterior metálico */}
      <div
        style={{ clipPath: `url("#${shapeId}")` }}
        className={`
          pointer-events-none relative h-full w-full
          overflow-hidden
          ${
            selected
              ? 'bg-gradient-to-br from-white via-pink-300 to-white'
              : 'bg-gradient-to-br from-[#ffeaf3] via-[#bd658c] to-[#74304f]'
          }
        `}
      >
        {/* Interior de la tarjeta */}
        <div
          style={{ clipPath: `url("#${shapeId}")` }}
          className={`
            absolute overflow-hidden
            bg-gradient-to-br
            from-[#fce1ec]
            via-[#d994b4]
            to-[#bd658c]
            ${compact ? 'inset-px' : 'inset-[2px]'}
          `}
        >
          {/* Iluminación superior */}
          <span
            aria-hidden="true"
            className="
              absolute inset-0
              bg-[radial-gradient(ellipse_at_65%_15%,#ffffffbb_0%,transparent_65%)]
            "
          />

          {/* Decoración diagonal */}
          <span
            aria-hidden="true"
            className="
              absolute inset-0
              bg-[linear-gradient(145deg,transparent_30%,#ffffff45_30%,#ffffff45_36%,transparent_36%,transparent_48%,#ffffff30_48%,#ffffff30_49%,transparent_49%)]
            "
          />

          {/* Marca de agua */}
          <span
            aria-hidden="true"
            className={`
              absolute -left-[4%] bottom-[30%]
              whitespace-nowrap font-black italic
              leading-none tracking-tighter
              text-[#74304f]/15
              ${
                variant === 'detail'
                  ? 'text-[100px]'
                  : variant === 'profile'
                    ? 'text-[52px]'
                    : compact
                      ? 'text-[20px]'
                      : 'text-[32px]'
              }
            `}
          >
            IPSUM
          </span>

          {/* Fotografía del jugador */}
          <div
            className={`
              absolute z-10 flex
              items-end justify-center
              ${
                expanded
                  ? 'left-[19%] right-0 top-[13%] bottom-[29%]'
                  : compact
                    ? 'inset-x-[5%] top-[15%] bottom-[29%]'
                    : 'left-[12%] right-[2%] top-[12%] bottom-[27%]'
              }
            `}
          >
            <PlayerAvatar
              src={player.avatar}
              className="
                h-full w-full
                object-contain object-bottom
                drop-shadow-[0_2px_4px_#74304f40]
              "
              fallback={
                <div
                  aria-hidden="true"
                  className={`
                    m-auto grid aspect-square w-[55%]
                    place-items-center rounded-full
                    border border-white/60
                    bg-white/25
                    font-black text-[#74304f]
                    ${styles.number}
                  `}
                >
                  {initials}
                </div>
              }
            />
          </div>

          {/* Dorsal, posición y monograma */}
          <div
            className="
              absolute left-[9%] top-[16%] z-20
              flex flex-col items-center
              text-[#34212e]
              [text-shadow:0_1px_2px_#ffffff80]
            "
          >
            <span
              className={`
                font-black leading-none tracking-tighter
                tabular-nums
                ${styles.number}
              `}
            >
              {player.number}
            </span>

            {!compact && position && (
              <span
                className={`
                  mt-0.5 font-extrabold uppercase
                  leading-none
                  ${styles.position}
                `}
              >
                {position}
              </span>
            )}

            {expanded && (
              <>
                <span
                  aria-hidden="true"
                  className="
                    my-1.5 h-px w-full
                    bg-[#74304f]/40
                  "
                />

                <span
                  aria-hidden="true"
                  className={`
                    font-black italic leading-none
                    ${styles.logo}
                  `}
                >
                  P
                </span>
              </>
            )}
          </div>

          {/* Panel inferior Rose Metallic */}
          <div
            className={`
              absolute inset-x-0 bottom-0 z-20
              border-t border-[#fce1ec]/80
              bg-gradient-to-br
              from-[#bd658c]
              via-[#9d426c]
              to-[#74304f]
              ${
                expanded
                  ? 'h-[30%]'
                  : compact
                    ? 'h-[31%]'
                    : 'h-[28%]'
              }
            `}
          >
            {/* Identidad del jugador */}
            <div
              className={`
                flex flex-col items-center
                px-[9%] text-center
                ${
                  variant === 'detail'
                    ? 'pt-2'
                    : compact
                      ? 'pt-px'
                      : 'pt-0.5'
                }
              `}
            >
              <span
                className={`
                  w-full truncate
                  font-black uppercase
                  leading-tight tracking-tight
                  text-white
                  [text-shadow:0_1px_2px_#542039]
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
                    text-pink-100
                    ${styles.name}
                  `}
                >
                  {player.name}
                </span>
              )}

              {expanded && (
                <>
                  <span
                    aria-hidden="true"
                    className="
                      mt-1 mb-0.5 h-px w-[40%]
                      bg-gradient-to-r
                      from-transparent
                      via-pink-200/60
                      to-transparent
                    "
                  />

                  <span
                    className={`
                      font-bold leading-none
                      tracking-[0.25em]
                      text-pink-200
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
      </div>
    </>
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
