import { Button } from '@/components/ui/button'
import { appName } from '@/lib/brand'
import { LogOut, Share2 } from 'lucide-react'
export function TeamHeader({
  onShare,
  onLogout,
}: {
  onShare: () => void
  onLogout?: () => void
}) {
  return (
    <header className="flex min-h-16 items-center gap-[26px] border-b border-white/[.07] bg-[#101014e8] px-[5%] max-[1120px]:px-[3%] max-[760px]:min-h-14 max-[760px]:gap-3 max-[760px]:px-[15px]">
      <a
        className="flex items-center gap-2 text-[17px] font-[750] tracking-[-.8px] whitespace-nowrap text-foreground no-underline max-[760px]:text-base"
        href="#"
      >
        <img
          src="/ipsum-monogram.svg"
          width={24}
          height={24}
          alt=""
          className="shrink-0"
        />
        <span className="text-primary">{appName}</span>
      </a>
      <div className="flex h-8 items-center gap-2.5 border-l border-white/[.125] pl-[22px] max-[760px]:gap-[7px] max-[760px]:pl-3 max-[380px]:hidden [&_div]:flex [&_div]:flex-col [&_div]:gap-[3px] [&_small]:text-[10px] [&_small]:text-[#aaa5ad] max-[760px]:[&_small]:hidden [&_strong]:text-xs [&_strong]:font-[650]">
        <span className="size-2 rounded-full bg-primary shadow-[0_0_10px_#f3a6c166]" />
        <div>
          <strong>Los del Miércoles</strong>
          <small>Alineación del equipo</small>
        </div>
      </div>
      <div className="ml-auto flex items-center gap-[15px] max-[760px]:gap-2">
        <Button
          variant="outline"
          className="h-8 cursor-pointer gap-[7px] rounded-[5px] border-[#343039] bg-card px-[11px] text-[11px] font-normal text-foreground hover:border-primary focus-visible:outline-2 focus-visible:outline-primary max-[760px]:h-[30px] max-[760px]:px-[9px] max-[760px]:text-[10px]"
          onClick={onShare}
        >
          <Share2 className="size-[15px]" /> Compartir
        </Button>
        {onLogout && (
          <Button
            variant="outline"
            className="h-8 cursor-pointer gap-1.5 border-[#343039] bg-card px-2 text-[11px] max-[760px]:h-[30px]"
            onClick={onLogout}
            aria-label="Cerrar sesión"
          >
            <LogOut className="size-[14px]" />
            <span className="max-[760px]:hidden">Salir</span>
          </Button>
        )}
      </div>
    </header>
  )
}
