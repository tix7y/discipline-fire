"use client";

import { useState } from "react";
import { Check, Copy, PlusCircle, Radio, Send, Swords, Trophy } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";
import { toDateKey } from "@/lib/dates";
import {
  buildDuelInviteUrl,
  buildTelegramShareUrl,
  openTelegramLink,
  triggerHapticImpact,
  triggerHapticNotification,
} from "@/lib/telegram";
import type { DuelBundle, TelegramUser, TrackerState } from "@/lib/types";
import { UserAvatar } from "./UserAvatar";

interface DuelsTabProps {
  user: TelegramUser;
  state: TrackerState;
  duelBundle: DuelBundle | null;
  dbError: string | null;
  isCreatingDuel: boolean;
  onCreateDuel: () => Promise<string>;
}

function copyTextFallback(value: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(value);
  }
  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  document.body.removeChild(textarea);
  return Promise.resolve();
}

export function DuelsTab({
  user,
  state,
  duelBundle,
  dbError,
  isCreatingDuel,
  onCreateDuel,
}: DuelsTabProps) {
  const [copied, setCopied] = useState(false);

  const todayKey = toDateKey(new Date());
  const myTodayDone = state.completions[todayKey]?.length ?? 0;
  const myTodayTotal = state.habits.length;

  const currentDuel = duelBundle?.duel ?? null;
  const previewDuelId = currentDuel?.id ?? `duel_${user.id}`;
  const displayedInviteUrl = buildDuelInviteUrl(previewDuelId);

  const handleCopyInvite = async (duelIdOverride?: string) => {
    triggerHapticImpact("light");
    const targetUrl = buildDuelInviteUrl(duelIdOverride ?? previewDuelId);
    try {
      await copyTextFallback(targetUrl);
    } catch {
      // Ignore clipboard failures
    }
    triggerHapticNotification("success");
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  };

  const handleChallengeFriend = async () => {
    const activePendingId =
      currentDuel?.status === "pending" ? currentDuel.id : await onCreateDuel();
    const freshInviteUrl = buildDuelInviteUrl(activePendingId);
    await handleCopyInvite(activePendingId);

    const shareText = `Вызываю тебя на 7-дневную дуэль дисциплины в @${APP_CONFIG.botUsername}! 🔥 Кто пропустит день — тот проиграл.`;
    const shareUrl = buildTelegramShareUrl(freshInviteUrl, shareText);
    openTelegramLink(shareUrl);
  };

  const handleNewDuel = async () => {
    triggerHapticImpact("medium");
    const newId = await onCreateDuel();
    await handleCopyInvite(newId);
  };

  // Resolve participant data (live Supabase rows blended with current user's instant local state)
  const isUserChallenger = currentDuel
    ? currentDuel.challenger_id === user.id
    : true;

  const challengerRow = duelBundle?.challenger ?? null;
  const opponentRow = duelBundle?.opponent ?? null;

  const leftParticipant = isUserChallenger
    ? {
        name: user.firstName,
        photoUrl: user.photoUrl,
        streak: state.streak,
        todayDone: myTodayDone,
        todayTotal: myTodayTotal,
        handle: user.username ? `@${user.username}` : "Вы",
      }
    : {
        name: challengerRow?.first_name ?? "Соперник",
        photoUrl: challengerRow?.photo_url ?? undefined,
        streak: challengerRow?.streak ?? 0,
        todayDone:
          challengerRow?.today_date === todayKey
            ? challengerRow.today_completed
            : 0,
        todayTotal: challengerRow?.today_total || 4,
        handle: challengerRow?.username
          ? `@${challengerRow.username}`
          : "Игрок 1",
      };

  const rightParticipant = currentDuel
    ? isUserChallenger
      ? opponentRow
        ? {
            name: opponentRow.first_name,
            photoUrl: opponentRow.photo_url ?? undefined,
            streak: opponentRow.streak,
            todayDone:
              opponentRow.today_date === todayKey
                ? opponentRow.today_completed
                : 0,
            todayTotal: opponentRow.today_total || 4,
            handle: opponentRow.username
              ? `@${opponentRow.username}`
              : "Соперник",
            isWaiting: false,
          }
        : {
            name: "Ожидаем друга",
            photoUrl: undefined,
            streak: 0,
            todayDone: 0,
            todayTotal: myTodayTotal || 4,
            handle: "Отправь ссылку ниже",
            isWaiting: true,
          }
      : {
          name: user.firstName,
          photoUrl: user.photoUrl,
          streak: state.streak,
          todayDone: myTodayDone,
          todayTotal: myTodayTotal,
          handle: user.username ? `@${user.username}` : "Вы",
          isWaiting: false,
        }
    : {
        name: "Максим (макет)",
        photoUrl: undefined,
        streak: 4,
        todayDone: 3,
        todayTotal: 4,
        handle: "@max_discipline",
        isWaiting: false,
      };

  const leftPercent =
    leftParticipant.todayTotal > 0
      ? Math.min(
          100,
          Math.round((leftParticipant.todayDone / leftParticipant.todayTotal) * 100)
        )
      : 0;

  const rightPercent =
    rightParticipant.todayTotal > 0
      ? Math.min(
          100,
          Math.round(
            (rightParticipant.todayDone / rightParticipant.todayTotal) * 100
          )
        )
      : 0;

  const combinedScore = leftPercent + rightPercent || 1;
  const leftBarShare =
    leftPercent === 0 && rightPercent === 0
      ? 50
      : Math.round((leftPercent / combinedScore) * 100);

  return (
    <div className="space-y-5">
      <header className="pt-1">
        <p className="text-xs font-medium uppercase tracking-widest text-zinc-500">
          Соревнование
        </p>
        <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-zinc-100">
          Дуэли дисциплины
        </h1>
      </header>

      {/* Challenge CTA Card */}
      <section className="space-y-3.5 rounded-2xl border border-orange-500/25 bg-gradient-to-br from-orange-500/12 via-[#16161a] to-[#16161a] p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500/15 text-orange-400">
            <Swords className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Дуэль 1 на 1 в реальном времени
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">
              Когда друг перейдёт по твоей ссылке, дуэль активируется
              автоматически и вы будете видеть прогресс друг друга онлайн.
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            disabled={isCreatingDuel}
            onClick={handleChallengeFriend}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-sm font-semibold text-black transition-all hover:bg-orange-400 disabled:opacity-60 active:scale-[0.98]"
          >
            <Send className="h-4 w-4" />
            {isCreatingDuel ? "Создание..." : "Бросить вызов другу"}
          </button>

          <button
            type="button"
            onClick={() => handleCopyInvite()}
            aria-label="Копировать ссылку приглашения"
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#0e0e10] px-3.5 py-3 text-xs font-medium text-zinc-200 transition-colors hover:border-white/20 active:scale-95"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" />
                <span className="text-emerald-400">Скопировано</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-zinc-400" />
                <span>Ссылка</span>
              </>
            )}
          </button>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0e0e10]/80 px-3 py-2">
          <span className="truncate font-mono text-[11px] text-zinc-400">
            {displayedInviteUrl}
          </span>
          <span className="ml-2 shrink-0 text-[10px] font-medium uppercase tracking-wider text-orange-400">
            startapp
          </span>
        </div>
      </section>

      {dbError && (
        <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.07] px-3.5 py-3 text-xs leading-relaxed text-amber-200/90">
          <p className="font-semibold text-amber-200">
            Требуется настройка таблиц Supabase
          </p>
          <p className="mt-1 text-amber-200/80">
            Выполни SQL-скрипт из <code className="font-mono">supabase/schema.sql</code>{" "}
            в Supabase SQL Editor, чтобы включить онлайн-дуэли. ({dbError})
          </p>
        </div>
      )}

      {/* Active Duel / Preview Card */}
      <section className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#16161a] p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {currentDuel?.status === "active" ? (
              <>
                <Radio className="h-3.5 w-3.5 text-emerald-400 animate-pulse" />
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  Активная дуэль · Live
                </span>
              </>
            ) : currentDuel?.status === "pending" ? (
              <>
                <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
                <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  Ожидает соперника
                </span>
              </>
            ) : (
              <>
                <span className="h-2 w-2 rounded-full bg-zinc-500" />
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Макет дуэли
                </span>
              </>
            )}
          </div>

          {currentDuel && (
            <button
              type="button"
              onClick={handleNewDuel}
              className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#0e0e10] px-2.5 py-1 text-[11px] text-zinc-400 hover:text-zinc-200"
            >
              <PlusCircle className="h-3 w-3" />
              Новая
            </button>
          )}
        </div>

        {/* Participants Header */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 pt-1">
          <div className="flex min-w-0 items-center gap-2.5">
            <UserAvatar
              name={leftParticipant.name}
              photoUrl={leftParticipant.photoUrl}
              size="md"
              ringClassName="border-orange-500/60"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-zinc-100">
                {leftParticipant.name}
              </p>
              <p className="truncate text-[11px] text-orange-400">
                🔥 {leftParticipant.streak} · {leftPercent}%
              </p>
            </div>
          </div>

          <span className="rounded-lg border border-white/[0.08] bg-[#0e0e10] px-2 py-1 text-[10px] font-bold tracking-widest text-zinc-500">
            VS
          </span>

          <div className="flex min-w-0 flex-row-reverse items-center gap-2.5 text-right">
            <UserAvatar
              name={rightParticipant.name}
              photoUrl={rightParticipant.photoUrl}
              size="md"
              ringClassName={
                rightParticipant.isWaiting
                  ? "border-dashed border-zinc-600"
                  : "border-indigo-400/50"
              }
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-zinc-100">
                {rightParticipant.name}
              </p>
              <p className="truncate text-[11px] text-indigo-300">
                {rightParticipant.isWaiting
                  ? "Ждём вход"
                  : `🔥 ${rightParticipant.streak} · ${rightPercent}%`}
              </p>
            </div>
          </div>
        </div>

        {/* Head-to-Head Progress Bar */}
        <div className="space-y-2 pt-1">
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#0e0e10] p-0.5 ring-1 ring-white/[0.08]">
            <div
              className="h-full rounded-l-full bg-gradient-to-r from-orange-600 to-orange-400 transition-all duration-500"
              style={{ width: `${leftBarShare}%` }}
            />
            <div
              className="h-full rounded-r-full bg-gradient-to-r from-indigo-500 to-indigo-400 transition-all duration-500"
              style={{ width: `${100 - leftBarShare}%` }}
            />
          </div>

          {/* Individual Live Progress */}
          <div className="space-y-2 rounded-xl border border-white/[0.06] bg-[#0e0e10]/70 p-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-zinc-300">
                  {leftParticipant.name} ({leftParticipant.handle})
                </span>
                <span className="text-orange-400 tabular-nums">
                  {leftParticipant.todayDone}/{leftParticipant.todayTotal} сегодня
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full bg-orange-500 transition-all duration-300"
                  style={{ width: `${leftPercent}%` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-zinc-300">
                  {rightParticipant.name} ({rightParticipant.handle})
                </span>
                <span className="text-indigo-300 tabular-nums">
                  {rightParticipant.isWaiting
                    ? "—"
                    : `${rightParticipant.todayDone}/${rightParticipant.todayTotal} сегодня`}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full bg-indigo-400 transition-all duration-300"
                  style={{ width: `${rightPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            Награда победителя
          </span>
          <span className="font-medium text-zinc-200">+2 ❄️ заморозки</span>
        </div>
      </section>
    </div>
  );
}
