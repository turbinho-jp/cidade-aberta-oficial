import { Download, Share, SquarePlus, X, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle,
} from "@/components/ui/drawer";
import { dismissInstallBanner, promptInstall, setIosSheetOpen, usePwaInstall } from "@/lib/pwa";

/** Botão discreto "Instalar App" para o cabeçalho. Só aparece quando dá para instalar. */
export function InstallAppButton({ className }: { className?: string }) {
  const { canInstall } = usePwaInstall();
  if (!canInstall) return null;
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className={`gap-1.5 text-muted-foreground hover:text-foreground ${className ?? ""}`}
      onClick={() => void promptInstall()}
      title="Instalar App"
      aria-label="Instalar App"
    >
      <Download className="w-4 h-4" aria-hidden />
      <span className="hidden sm:inline md:hidden lg:inline">Instalar App</span>
    </Button>
  );
}

/** Banner flutuante na parte de baixo da tela + folha de instruções do iOS. Montar uma vez no Layout. */
export function InstallAppPrompts() {
  const { showBanner, iosSheetOpen } = usePwaInstall();

  return (
    <>
      {showBanner && !iosSheetOpen && (
        <div
          role="dialog"
          aria-label="Instalar o Cidade Aberta"
          className="fixed inset-x-4 z-30 mx-auto max-w-md rounded-xl border bg-card text-card-foreground shadow-lg p-4 animate-in fade-in slide-in-from-bottom-4 duration-300 md:left-auto md:right-4 md:mx-0"
          style={{ bottom: "calc(1rem + env(safe-area-inset-bottom))" }}
        >
          <div className="flex items-start gap-3">
            <img src="/icons/icon-192.png" alt="" width={44} height={44} className="w-11 h-11 rounded-xl shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-tight">Instalar o Cidade Aberta</p>
              <p className="text-sm text-muted-foreground mt-0.5">
                Adicione à tela inicial: abre rápido e ocupa 0 espaço
              </p>
            </div>
            <button
              type="button"
              onClick={dismissInstallBanner}
              className="p-1 -m-1 text-muted-foreground hover:text-foreground"
              aria-label="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-3 flex items-center justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={dismissInstallBanner}>
              Agora não
            </Button>
            <Button type="button" size="sm" className="font-semibold" onClick={() => void promptInstall()}>
              Instalar
            </Button>
          </div>
        </div>
      )}

      <Drawer open={iosSheetOpen} onOpenChange={setIosSheetOpen}>
        <DrawerContent>
          <div className="mx-auto w-full max-w-md pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <DrawerHeader className="text-left">
              <DrawerTitle>Instalar o Cidade Aberta</DrawerTitle>
              <DrawerDescription>Leva 3 toques no Safari. O app aparece na sua tela inicial.</DrawerDescription>
            </DrawerHeader>
            <ol className="px-4 space-y-4">
              <Step n={1} text="Toque em Compartilhar, na barra do Safari">
                <div className="mt-2 flex items-center justify-around rounded-lg bg-muted px-3 py-2 text-muted-foreground">
                  <span className="text-lg" aria-hidden>‹</span>
                  <span className="text-lg" aria-hidden>›</span>
                  <span className="relative flex items-center justify-center w-9 h-9 rounded-full bg-primary text-primary-foreground ring-4 ring-primary/25 animate-pulse">
                    <Share className="w-4 h-4" aria-label="Compartilhar" />
                  </span>
                  <span className="w-4 h-4 border-2 rounded-sm border-current opacity-60" aria-hidden />
                  <MoreHorizontal className="w-4 h-4 opacity-60" aria-hidden />
                </div>
              </Step>
              <Step n={2} text="Role o menu e toque em “Adicionar à Tela de Início”">
                <div className="mt-2 flex items-center justify-between rounded-lg border bg-card px-3 py-2.5 text-sm font-medium">
                  Adicionar à Tela de Início
                  <SquarePlus className="w-5 h-5 text-primary" aria-hidden />
                </div>
              </Step>
              <Step n={3} text="Toque em “Adicionar”, no canto superior direito" />
            </ol>
            <div className="px-4 mt-5">
              <Button type="button" variant="outline" className="w-full" onClick={() => setIosSheetOpen(false)}>
                Entendi
              </Button>
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}

function Step({ n, text, children }: { n: number; text: string; children?: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center mt-0.5">
        {n}
      </span>
      <div className="flex-1">
        <p className="text-sm font-medium leading-snug">{text}</p>
        {children}
      </div>
    </li>
  );
}
