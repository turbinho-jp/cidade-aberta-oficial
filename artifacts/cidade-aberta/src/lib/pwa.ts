/**
 * PWA: registro do service worker e estado de instalação do app.
 *
 * Este módulo é importado em main.tsx, antes do React montar, porque o Chrome dispara
 * `beforeinstallprompt` cedo e o evento se perde se ninguém estiver ouvindo.
 * Android/Chrome/Edge: guarda o evento e chama o diálogo nativo em `promptInstall()`.
 * iOS/Safari não tem esse evento: `promptInstall()` abre a folha com o passo a passo
 * (Compartilhar > Adicionar à Tela de Início).
 */
import { useSyncExternalStore } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface PwaState {
  deferred: BeforeInstallPromptEvent | null;
  installed: boolean;
  isIos: boolean;
  bannerReady: boolean;
  dismissed: boolean;
  iosSheetOpen: boolean;
}

const DISMISS_KEY = "ca:pwa-install-dismissed-at";
const DISMISS_DAYS = 30;
const BANNER_DELAY_MS = 4000;

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia?.("(display-mode: standalone)").matches || nav.standalone === true;
}

function detectIos(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const iosDevice = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  // Navegadores embutidos (Instagram, Facebook, WhatsApp...) não têm "Adicionar à Tela de Início".
  const inApp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|TikTok/i.test(ua);
  return iosDevice && !inApp;
}

function readDismissed(): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY));
    return Number.isFinite(at) && at > 0 && Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

let state: PwaState = {
  deferred: null,
  installed: detectStandalone(),
  isIos: detectIos(),
  bannerReady: false,
  dismissed: readDismissed(),
  iosSheetOpen: false,
};
const listeners = new Set<() => void>();

function setState(patch: Partial<PwaState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // esconde a mini-barra do Chrome; o convite é do próprio app
    setState({ deferred: e as BeforeInstallPromptEvent });
  });
  window.addEventListener("appinstalled", () => setState({ installed: true, deferred: null, iosSheetOpen: false }));
  window.matchMedia?.("(display-mode: standalone)").addEventListener?.("change", (e) => {
    if (e.matches) setState({ installed: true });
  });
  // O banner só aparece alguns segundos depois de abrir o site, para não atrapalhar a primeira tela.
  window.setTimeout(() => setState({ bannerReady: true }), BANNER_DELAY_MS);
}

/** Registra o service worker (só em produção, para não atrapalhar o `vite dev`). */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch(() => {
      /* sem service worker o site funciona igual, só não fica instalável */
    });
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
const getSnapshot = () => state;

/** Abre o convite do navegador (Android/desktop) ou a folha de instruções (iOS). */
export async function promptInstall(): Promise<void> {
  const { deferred, isIos, installed } = state;
  if (installed) return;
  if (deferred) {
    setState({ deferred: null }); // o evento só pode ser usado uma vez
    try {
      await deferred.prompt();
      await deferred.userChoice;
    } catch {
      /* o usuário fechou ou o navegador recusou */
    }
    return;
  }
  if (isIos) setState({ iosSheetOpen: true });
}

export function setIosSheetOpen(open: boolean) {
  setState({ iosSheetOpen: open });
}

/** "Agora não": some por 30 dias neste aparelho (localStorage). O botão do cabeçalho continua. */
export function dismissInstallBanner() {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    /* modo privado: some só até recarregar */
  }
  setState({ dismissed: true });
}

export function usePwaInstall() {
  const s = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const canInstall = !s.installed && (s.deferred !== null || s.isIos);
  return {
    canInstall,
    isIos: s.isIos,
    showBanner: canInstall && s.bannerReady && !s.dismissed,
    iosSheetOpen: s.iosSheetOpen,
  };
}
