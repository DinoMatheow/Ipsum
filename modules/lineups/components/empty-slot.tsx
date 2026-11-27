import { Plus } from 'lucide-react'

export function EmptySlot({
  slot,
  onSelect,
}: {
  slot: string
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex h-[78px] w-[60px] flex-col items-center justify-center gap-1 rounded-[10px] border border-dashed border-[#f3a6c1a8] bg-[#1010148a] text-[9px] font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#ffe0eb] max-[760px]:h-[59px] max-[760px]:w-[46px] max-[760px]:text-[8px] max-[380px]:h-[54px] max-[380px]:w-[41px]"
    >
      <span className="grid size-[23px] place-items-center rounded-full bg-primary text-primary-foreground max-[760px]:size-[19px]">
        <Plus size={14} />
      </span>
      <span>{slot}</span>
    </button>
  )
}
