import { sports } from '@/modules/lineups/config/sports'
import type { SportKey } from '@/modules/lineups/types/lineup'
export function SportsTabs({
  sport,
  starterCount,
  onSportChange,
}: {
  sport: SportKey
  starterCount: (sport: SportKey) => number | undefined
  onSportChange: (sport: SportKey) => void
}) {
  return (
    <nav
      className="mb-4 grid max-w-[680px] grid-cols-3 gap-2 border-b border-[#39353b] max-[760px]:-mx-[3px] max-[760px]:mb-3.5 max-[760px]:max-w-none max-[760px]:gap-0.5"
      aria-label="Seleccionar deporte"
    >
      {sports.map((item) => {
        const count = starterCount(item.key)
        return (
          <button
            key={item.key}
            aria-current={sport === item.key ? 'page' : undefined}
            className="group relative flex h-[51px] cursor-pointer items-center gap-[9px] px-3 text-left text-[#c1bdc4] hover:bg-white/[.03] focus-visible:outline-primary aria-[current=page]:text-white max-[760px]:h-[49px] max-[760px]:gap-[5px] max-[760px]:px-1.5 max-[380px]:gap-1 max-[380px]:px-1"
            onClick={() => onSportChange(item.key)}
          >
            <span className="text-base max-[760px]:text-sm">{item.icon}</span>
            <span className="text-xs font-[650] max-[760px]:text-[10px] max-[380px]:text-[9px]">
              {item.name}
            </span>
            <span className="ml-auto font-mono text-[11px] text-[#d0cbd2] group-aria-[current=page]:text-primary max-[760px]:text-[10px]">
              {count ?? '—'}
              <i className="mx-0.5 text-[#8f8991] not-italic">/</i>
              {item.max}
            </span>
            <span className="absolute inset-x-3 -bottom-px h-0.5 group-aria-[current=page]:bg-[#3a343a]">
              <i
                className="block h-full bg-primary transition-[width] duration-300"
                style={{ width: `${((count ?? 0) / item.max) * 100}%` }}
              />
            </span>
          </button>
        )
      })}
    </nav>
  )
}
