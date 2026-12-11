"use client";

import { useState } from "react";
import { ExternalLink, Heart, Send } from "lucide-react";
import { UserAvatar } from "./UserAvatar";
import { APP_CONFIG } from "@/lib/config";
import { getCurrentMonthGrid, toDateKey } from "@/lib/dates";
import {
  openTelegramLink,
  triggerHapticImpact,
  triggerHapticSelection,
} from "@/lib/telegram";
import type { TelegramUser, TrackerState } from "@/lib/types";

interface ProfileTabProps {
  user: TelegramUser;
  state: TrackerState;
}

export function ProfileTab({ user, state }: ProfileTabProps) {
  const todayKey = toDateKey(new Date());
  const [selectedDayKey, setSelectedDayKey] = useState<string>(todayKey);

  const monthGrid = getCurrentMonthGrid();
  const totalHabits = state.habits.length;

  const totalCheckins = Object.values(state.completions).reduce(
    (sum, ids) => sum + ids.length,
    0
  );

  const getHeatmapStyle = (dateKey: string, isFuture: boolean) => {
    if (isFuture) {
      return "bg-white/[0.02] text-zinc-700 cursor-not-allowed";
    }
    if (state.frozenDates.includes(dateKey)) {
      return "bg-sky-500/35 text-sky-200 ring-1 ring-sky-400/40";
    }
    const doneCount = state.completions[dateKey]?.length ?? 0;
    if (doneCount === 0 || totalHabits === 0) {
      return "bg-[#1c1c21] text-zinc-500 hover:bg-[#24242b]";
    }
    const ratio = doneCount / totalHabits;
    if (ratio >= 1) {
      return "bg-orange-500 text-black font-semibold shadow-[0_0_10px_rgba(249,115,22,0.35)]";
    }
    if (ratio >= 0.5) {
      return "bg-orange-500/55 text-orange-50";
    }
    return "bg-orange-500/25 text-orange-200";
  };

  const selectedDoneCount = state.completions[selectedDayKey]?.length ?? 0;
  const selectedPercent =
    totalHabits > 0
      ? Math.min(100, Math.round((selectedDoneCount / totalHabits) * 100))
      : 0;

  const handleSubscribeChannel = () => {
    openTelegramLink(APP_CONFIG.authorChannelUrl);
  };

  // Required Telegram SDK openLink behavior for Monobank Jar / external links
  const handleDonate = () => {
    triggerHapticImpact("medium");
    if (typeof window !== "undefined" && window.Telegram?.WebApp?.openLink) {
      try {
        window.Telegram.WebApp.openLink(APP_CONFIG.monobankDonateUrl);
        return;
      } catch {
        // Fallback if WebApp.openLink is unavailable in browser preview
      }
    }
    if (typeof window !== "undefined") {
      window.open(APP_CONFIG.monobankDonateUrl, "_blank", "noopener,noreferrer");
    }
  };

  const displayName = [user.firstName, user.lastName].filter(Boolean).join(" ");

  return (
    <div className="space-y-5">
      <header className="pt-1">
        <p className="text-xs font-medium uppercase tracking-widest text-zinc-500">
          Аккаунт
        </p>
        <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-zinc-100">
          Профиль
        </h1>
      </header>

      {/* Telegram User Card */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#16161a] p-4">
        <div className="flex items-center gap-3.5">
          <UserAvatar
            name={displayName}
            photoUrl={user.photoUrl}
            size="lg"
            ringClassName="border-orange-500/40"
          />

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-base font-semibold text-zinc-100">
              {displayName}
            </h2>
            <p className="truncate text-xs text-zinc-400">
              {user.username ? `@${user.username}` : "Telegram Mini App"}
            </p>
            <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-[#0e0e10] px-2.5 py-0.5 text-[10px] text-zinc-400">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  user.isTelegramEnv ? "bg-emerald-400" : "bg-zinc-500"
                }`}
              />
              {user.isTelegramEnv ? "Подключено через Telegram" : "Web-превью"}
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-3.5 text-center">
          <div className="rounded-xl bg-[#0e0e10]/70 py-2">
            <p className="text-base font-bold text-zinc-100 tabular-nums">
              🔥 {state.streak}
            </p>
            <p className="text-[10px] text-zinc-500">Серия</p>
          </div>
          <div className="rounded-xl bg-[#0e0e10]/70 py-2">
            <p className="text-base font-bold text-sky-300 tabular-nums">
              ❄️ {state.freezes}
            </p>
            <p className="text-[10px] text-zinc-500">Заморозки</p>
          </div>
          <div className="rounded-xl bg-[#0e0e10]/70 py-2">
            <p className="text-base font-bold text-zinc-100 tabular-nums">
              ✅ {totalCheckins}
            </p>
            <p className="text-[10px] text-zinc-500">Отметок</p>
          </div>
        </div>
      </section>

      {/* Monthly Activity Heatmap */}
      <section className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#16161a] p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Календарь активности
            </h2>
            <p className="text-xs text-zinc-500">{monthGrid.monthLabel}</p>
          </div>

          <div className="flex items-center gap-1 text-[10px] text-zinc-500">
            <span>Меньше</span>
            <span className="h-2.5 w-2.5 rounded-[3px] bg-[#1c1c21]" />
            <span className="h-2.5 w-2.5 rounded-[3px] bg-orange-500/25" />
            <span className="h-2.5 w-2.5 rounded-[3px] bg-orange-500/55" />
            <span className="h-2.5 w-2.5 rounded-[3px] bg-orange-500" />
            <span>Больше</span>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {monthGrid.weekdayLabels.map((label) => (
            <span
              key={label}
              className="text-[10px] font-medium text-zinc-500"
            >
              {label}
            </span>
          ))}
        </div>

        {/* Heatmap Cells */}
        <div className="grid grid-cols-7 gap-1.5">
          {monthGrid.cells.map((cell, index) => {
            if (!cell.dateKey || cell.dayNumber === null) {
              return <div key={`empty-${index}`} className="aspect-square" />;
            }

            const dateKey = cell.dateKey;
            const isSelected = dateKey === selectedDayKey;

            return (
              <button
                key={dateKey}
                type="button"
                disabled={cell.isFuture}
                onClick={() => {
                  triggerHapticSelection();
                  setSelectedDayKey(dateKey);
                }}
                className={`flex aspect-square items-center justify-center rounded-lg text-[11px] tabular-nums transition-all ${getHeatmapStyle(
                  dateKey,
                  cell.isFuture
                )} ${
                  isSelected
                    ? "ring-2 ring-white/80 ring-offset-1 ring-offset-[#16161a]"
                    : ""
                } ${cell.isToday && !isSelected ? "ring-1 ring-orange-400/70" : ""}`}
              >
                {cell.dayNumber}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0e0e10]/80 px-3 py-2 text-xs">
          <span className="text-zinc-400">{selectedDayKey}</span>
          <span className="font-medium text-zinc-200 tabular-nums">
            {state.frozenDates.includes(selectedDayKey)
              ? "❄️ День заморожен"
              : `${selectedDoneCount}/${totalHabits} привычек (${selectedPercent}%)`}
          </span>
        </div>
      </section>

      {/* Author Channel & Monobank Support */}
      <section className="space-y-3">
        <button
          type="button"
          onClick={handleSubscribeChannel}
          className="flex w-full items-center justify-between rounded-2xl border border-white/[0.08] bg-[#16161a] px-4 py-3.5 text-left transition-colors hover:border-sky-400/40 active:scale-[0.99]"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <Send className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-zinc-100">
                Подписаться на канал автора
              </p>
              <p className="text-xs text-zinc-500">t.me/Werboww</p>
            </div>
          </div>
          <ExternalLink className="h-4 w-4 text-zinc-500" />
        </button>

        <button
          type="button"
          onClick={handleDonate}
          className="group relative flex w-full items-center justify-between overflow-hidden rounded-2xl border border-amber-400/35 bg-gradient-to-r from-[#1f1914] via-[#271c12] to-[#1a1816] px-4 py-4 text-left shadow-[0_8px_28px_rgba(249,115,22,0.14)] transition-all hover:border-amber-400/60 active:scale-[0.98]"
        >
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-400 text-black shadow-md">
              <Heart className="h-5 w-5 fill-black/80" />
            </span>
            <div>
              <p className="text-sm font-bold tracking-tight text-amber-100">
                Поддержать автора (Monobank)
              </p>
              <p className="mt-0.5 text-xs text-amber-200/70">
                Открыть в системном браузере или приложении банка
              </p>
            </div>
          </div>
          <ExternalLink className="h-4 w-4 shrink-0 text-amber-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </button>
      </section>
    </div>
  );
}
