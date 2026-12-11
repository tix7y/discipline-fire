import { APP_CONFIG } from "./config";
import type { TelegramInitResult, TelegramUser } from "./types";

const LOCAL_BROWSER_ID_KEY = "discipline_fire_browser_id_v1";

interface TelegramWebAppWindow {
  initData?: string;
  platform?: string;
  initDataUnsafe?: {
    start_param?: string;
    user?: {
      id?: number;
      first_name?: string;
      last_name?: string;
      username?: string;
      photo_url?: string;
    };
  };
  ready?: () => void;
  expand?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  setBottomBarColor?: (color: string) => void;
  openLink?: (url: string, options?: { try_instant_view?: boolean }) => void;
  openTelegramLink?: (url: string) => void;
  HapticFeedback?: {
    impactOccurred: (
      style: "light" | "medium" | "heavy" | "rigid" | "soft"
    ) => void;
    notificationOccurred: (type: "error" | "success" | "warning") => void;
    selectionChanged: () => void;
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebAppWindow;
    };
  }
}

type TwaSdk = (typeof import("@twa-dev/sdk"))["default"];

let cachedSdk: TwaSdk | null = null;

async function getSdk(): Promise<TwaSdk | null> {
  if (typeof window === "undefined") return null;
  if (cachedSdk) return cachedSdk;
  try {
    const mod = await import("@twa-dev/sdk");
    cachedSdk = mod.default;
    return cachedSdk;
  } catch {
    return null;
  }
}

function getSyncWebApp(): TelegramWebAppWindow | TwaSdk | null {
  if (typeof window === "undefined") return null;
  if (cachedSdk) return cachedSdk;
  return window.Telegram?.WebApp ?? null;
}

function getOrCreateBrowserUserId(): number {
  if (typeof window === "undefined") return 900000001;
  try {
    const stored = window.localStorage.getItem(LOCAL_BROWSER_ID_KEY);
    if (stored) {
      const parsed = Number(stored);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    const generated = 900000000 + Math.floor(Math.random() * 99999999);
    window.localStorage.setItem(LOCAL_BROWSER_ID_KEY, String(generated));
    return generated;
  } catch {
    return 900000001;
  }
}

export async function initTelegramApp(): Promise<TelegramInitResult> {
  const fallbackId = getOrCreateBrowserUserId();
  const fallbackUser: TelegramUser = {
    id: fallbackId,
    firstName: "Атлет",
    username: "discipline_user",
    isTelegramEnv: false,
  };

  if (typeof window === "undefined") {
    return { user: fallbackUser, startParam: null };
  }

  const urlParams = new URLSearchParams(window.location.search);
  const urlStartParam =
    urlParams.get("tgWebAppStartParam") || urlParams.get("startapp");

  const sdk = await getSdk();
  const webApp = sdk ?? window.Telegram?.WebApp;

  if (!webApp) {
    return { user: fallbackUser, startParam: urlStartParam };
  }

  try {
    webApp.ready?.();
    webApp.expand?.();
    webApp.setHeaderColor?.("#0e0e10");
    webApp.setBackgroundColor?.("#0e0e10");
    if (
      "setBottomBarColor" in webApp &&
      typeof webApp.setBottomBarColor === "function"
    ) {
      webApp.setBottomBarColor("#0e0e10");
    }
  } catch {
    // Ignore unsupported WebApp methods outside Telegram client
  }

  const startParam = webApp.initDataUnsafe?.start_param ?? urlStartParam ?? null;
  const tgUser = webApp.initDataUnsafe?.user;
  const isTelegramEnv = Boolean(
    tgUser ||
      (webApp.initData && webApp.initData.length > 0) ||
      (webApp.platform && webApp.platform !== "unknown")
  );

  if (!tgUser) {
    return {
      user: {
        ...fallbackUser,
        isTelegramEnv,
      },
      startParam,
    };
  }

  return {
    user: {
      id: tgUser.id ?? fallbackId,
      firstName: tgUser.first_name || "Атлет",
      lastName: tgUser.last_name,
      username: tgUser.username,
      photoUrl: tgUser.photo_url,
      isTelegramEnv,
    },
    startParam,
  };
}

export function triggerHapticImpact(
  style: "light" | "medium" | "heavy" = "light"
): void {
  const webApp = getSyncWebApp();
  try {
    webApp?.HapticFeedback?.impactOccurred(style);
  } catch {
    // Ignore outside Telegram
  }
}

export function triggerHapticNotification(
  type: "success" | "warning" | "error"
): void {
  const webApp = getSyncWebApp();
  try {
    webApp?.HapticFeedback?.notificationOccurred(type);
  } catch {
    // Ignore outside Telegram
  }
}

export function triggerHapticSelection(): void {
  const webApp = getSyncWebApp();
  try {
    webApp?.HapticFeedback?.selectionChanged();
  } catch {
    // Ignore outside Telegram
  }
}

/**
 * Opens an external URL using Telegram WebApp.openLink when inside Telegram,
 * falling back to window.open in a regular browser.
 */
export function openExternalLink(url: string): void {
  triggerHapticImpact("light");

  if (typeof window === "undefined") return;

  try {
    if (window.Telegram?.WebApp?.openLink) {
      window.Telegram.WebApp.openLink(url);
      return;
    }
    const sdk = cachedSdk;
    if (sdk?.openLink) {
      sdk.openLink(url);
      return;
    }
  } catch {
    // Fallback to browser window.open below
  }

  window.open(url, "_blank", "noopener,noreferrer");
}

/**
 * Opens a Telegram URL (channel, bot, or share link) via WebApp.openTelegramLink
 * inside Telegram, or opens in a new browser tab outside Telegram.
 */
export function openTelegramLink(url: string): void {
  triggerHapticImpact("light");

  if (typeof window === "undefined") return;

  const webApp = getSyncWebApp();
  const isTelegramClient = Boolean(
    webApp?.initData && webApp.initData.length > 0
  );

  try {
    if (isTelegramClient && webApp?.openTelegramLink) {
      webApp.openTelegramLink(url);
      return;
    }
  } catch {
    // Fallback below
  }

  window.open(url, "_blank", "noopener,noreferrer");
}

export function buildDuelInviteUrl(duelId: string): string {
  const normalized = duelId.startsWith("duel_") ? duelId : `duel_${duelId}`;
  return `${APP_CONFIG.botUrl}?startapp=${normalized}`;
}

export function buildTelegramShareUrl(inviteUrl: string, text: string): string {
  const params = new URLSearchParams({
    url: inviteUrl,
    text,
  });
  return `https://t.me/share/url?${params.toString()}`;
}

export function formatDaysRu(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} день`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} дня`;
  }
  return `${count} дней`;
}
