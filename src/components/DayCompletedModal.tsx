"use client";

import { Send, X } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";
import {
  buildTelegramShareUrl,
  formatDaysRu,
  openTelegramLink,
  triggerHapticImpact,
} from "@/lib/telegram";

interface DayCompletedModalProps {
  streak: number;
  completedCount: number;
  onClose: () => void;
}

export function DayCompletedModal({
  streak,
  completedCount,
  onClose,
}: DayCompletedModalProps) {
  const streakLabel = formatDaysRu(streak);

  const handleShareResult = () => {
    const shareText = `🔥 День закрыт (${completedCount}/${completedCount})! Моя серия дисциплины: ${streakLabel}. Попробуй удержать темп в @${APP_CONFIG.botUsername}!`;
    const shareUrl = buildTelegramShareUrl(APP_CONFIG.botUrl, shareText);
    openTelegramLink(shareUrl);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm">
      <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-orange-500/35 bg-[#16161a] p-6 text-center shadow-[0_20px_60px_rgba(249,115,22,0.25)]">
        <button
          type="button"
          onClick={() => {
            triggerHapticImpact("light");
            onClose();
          }}
          aria-label="Закрыть окно"
          className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.06] text-zinc-400 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-orange-500/30 bg-gradient-to-br from-orange-500/25 to-amber-500/10 text-4xl shadow-inner">
          🔥
        </div>

        <h2 className="mt-4 text-xl font-bold tracking-tight text-white">
          🔥 День закрыт!
        </h2>
        <p className="mt-1.5 text-base font-semibold text-orange-400">
          Серия: {streakLabel}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-zinc-400">
          Все {completedCount} привычки на сегодня выполнены. Дисциплина
          становится твоей базой.
        </p>

        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            onClick={handleShareResult}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-orange-500 px-4 py-3.5 text-sm font-semibold text-black transition-all hover:bg-orange-400 active:scale-[0.98]"
          >
            <Send className="h-4 w-4" />
            Поделиться результатом в Telegram
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHapticImpact("light");
              onClose();
            }}
            className="w-full rounded-2xl border border-white/[0.08] bg-[#0e0e10] px-4 py-3 text-xs font-medium text-zinc-300 transition-colors hover:text-white active:scale-[0.98]"
          >
            Продолжить
          </button>
        </div>
      </div>
    </div>
  );
}
