import { Skeleton } from '@/components/ui/skeleton'

export function PlayerListSkeleton({ mobile }: { mobile: boolean }) {
  return (
    <div role="status">
      <span className="sr-only">Cargando jugadores…</span>
      <div aria-hidden="true">
        {Array.from({ length: 7 }, (_, index) => (
          <div
            key={index}
            className={`flex items-center gap-[9px] ${mobile ? 'px-[5px] py-2.5' : 'px-1.5 py-2'}`}
          >
            <Skeleton className="size-[34px] shrink-0 rounded-full" />
            <div className="flex flex-col gap-1">
              <Skeleton className="h-2.5 w-20" />
              <Skeleton className="h-2 w-14" />
            </div>
            <Skeleton className="ml-auto size-3.5" />
          </div>
        ))}
      </div>
    </div>
  )
}
