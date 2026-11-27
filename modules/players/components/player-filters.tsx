import { Search } from 'lucide-react'

export const playerFilters = ['Disponibles', 'Titulares', 'Todos'] as const
export type PlayerFilter = (typeof playerFilters)[number]

type PlayerFiltersProps = {
  query: string
  onQuery: (query: string) => void
  filter: PlayerFilter
  onFilter: (filter: PlayerFilter) => void
  mobile?: boolean
}

export function PlayerFilters({
  query,
  onQuery,
  filter,
  onFilter,
  mobile,
}: PlayerFiltersProps) {
  return (
    <>
      <label className="mx-[11px] mb-2.5 flex h-9 items-center gap-2 rounded-[5px] border border-[#3a353d] bg-[#141419] px-[9px] text-[#c1bbc4] focus-within:border-primary">
        <Search size={15} />
        <input
          className="min-w-0 flex-1 bg-transparent text-[11px] text-foreground outline-none placeholder:text-[#aaa3ad]"
          aria-label="Buscar jugador"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder="Buscar jugador..."
        />
      </label>
      {!mobile && (
        <div className="flex gap-1 border-b border-[#343039] px-[11px] pb-[9px]">
          {playerFilters.map((item) => (
            <button
              type="button"
              key={item}
              aria-pressed={item === filter}
              className="cursor-pointer rounded-[3px] px-[7px] py-[5px] text-[9px] text-[#c6c0c8] aria-pressed:bg-primary aria-pressed:font-[650] aria-pressed:text-primary-foreground"
              onClick={() => onFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>
      )}
    </>
  )
}
