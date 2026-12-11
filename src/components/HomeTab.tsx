"use client";

import { useState, type FormEvent } from "react";
import { Check, Plus, Snowflake, Trash2, X } from "lucide-react";
import { UserAvatar } from "./UserAvatar";
import { getCurrentWeekDays, toDateKey } from "@/lib/dates";
import { isDayFullyCompleted } from "@/lib/storage";
import {
  triggerHapticImpact,
  triggerHapticSelection,
} from "@/lib/telegram";
import type { TelegramUser, TrackerState } from "@/lib/types";

interface HomeTabProps {
  state: TrackerState;
  user: TelegramUser;
  onToggleHabit: (habitId: string, dateKey: string) => void;
  onAddHabit: (title: string, emoji: string) => void;
  onDeleteHabit: (habitId: string) => void;
  onFreezeDay: (dateKey: string) => void;
}

const EMOJI_PRESETS = ["🔥", "💧", "⚡", "📖", "🎯", "🏃", "🧘", "💻"];

export function HomeTab({
  state,
  user,
  onToggleHabit,
  onAddHabit,
  onDeleteHabit,
  onFreezeDay,
}: HomeTabProps) {
  const todayKey = toDateKey(new Date());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newEmoji, setNewEmoji] = useState("🔥");
  const [showFreezeHint, setShowFreezeHint] = useState(false);

  const weekDays = getCurrentWeekDays();
  const activeDateKey = selectedDateKey;
  const completedIds = state.completions[activeDateKey] ?? [];
  const totalHabits = state.habits.length;
  const completedCount = state.habits.filter((h) =>
    completedIds.includes(h.id)
  ).length;
  const progressPercent =
    totalHabits > 0 ? Math.round((completedCount / totalHabits) * 100) : 0;
  const isTodaySelected = activeDateKey === todayKey;
  const isSelectedDayDone = isDayFullyCompleted(state, activeDateKey);
  const isSelectedDayFrozen = state.frozenDates.includes(activeDateKey);

  const handleSubmitHabit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    onAddHabit(trimmed, newEmoji);
    setNewTitle("");
    setNewEmoji("🔥");
    setIsAdding(false);
  };

  return (
    <div className="space-y-5">
      {/* Top greeting + mini status */}
      <header className="flex items-center justify-between pt-1">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-zinc-500">
            Discipline Fire
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-zinc-100">
            Привет, {user.firstName}
          </h1>
        </div>
        <UserAvatar name={user.firstName} photoUrl={user.photoUrl} size="md" />
      </header>

      {/* Streak & Freeze Counters */}
      <section className="grid grid-cols-2 gap-3">
        <div
          className={`relative overflow-hidden rounded-2xl border p-4 transition-colors ${
            isDayFullyCompleted(state, todayKey)
              ? "border-orange-500/40 bg-gradient-to-br from-orange-500/15 via-[#16161a] to-[#16161a]"
              : "border-white/[0.08] bg-[#16161a]"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">
              Ударный режим
            </span>
            <span className="text-lg leading-none" aria-hidden="true">
              🔥
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-bold tracking-tight text-white tabular-nums">
              {state.streak}
            </span>
            <span className="text-xs text-zinc-500">дн.</span>
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">
            {isDayFullyCompleted(state, todayKey)
              ? "Сегодня огонёк продлён"
              : "Закрой все привычки дня"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHapticSelection();
            setShowFreezeHint((prev) => !prev);
          }}
          className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#16161a] p-4 text-left transition-colors hover:border-sky-500/30 active:scale-[0.98]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">Заморозки</span>
            <span className="text-lg leading-none" aria-hidden="true">
              ❄️
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-bold tracking-tight text-sky-300 tabular-nums">
              {state.freezes}
            </span>
            <span className="text-xs text-zinc-500">шт.</span>
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">
            Защита серии при пропуске
          </p>
        </button>
      </section>

      {showFreezeHint && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-sky-500/20 bg-sky-500/[0.07] px-3.5 py-3 text-xs text-sky-200/90">
          <p className="leading-relaxed">
            Заморозка ❄️ сохраняет ударный режим, если день пропущен. Выбери
            прошедший день недели в календаре и нажми «Заморозить день».
          </p>
          <button
            type="button"
            onClick={() => setShowFreezeHint(false)}
            className="shrink-0 text-sky-300/70 hover:text-sky-200"
            aria-label="Закрыть подсказку"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Horizontal Week Calendar (Mon-Sun) */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#16161a] p-3.5">
        <div className="mb-2.5 flex items-center justify-between px-1">
          <span className="text-xs font-medium text-zinc-400">
            Текущая неделя
          </span>
          <span className="text-[11px] text-zinc-500">
            {isTodaySelected ? "Сегодня" : activeDateKey}
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {weekDays.map((day) => {
            const isSelected = day.dateKey === activeDateKey;
            const dayCompleted = isDayFullyCompleted(state, day.dateKey);
            const dayPartial =
              !dayCompleted &&
              (state.completions[day.dateKey]?.length ?? 0) > 0;
            const dayFrozen = state.frozenDates.includes(day.dateKey);

            return (
              <button
                key={day.dateKey}
                type="button"
                disabled={day.isFuture}
                onClick={() => {
                  triggerHapticSelection();
                  setSelectedDateKey(day.dateKey);
                }}
                className={`flex flex-col items-center justify-between rounded-xl py-2 transition-all ${
                  day.isFuture
                    ? "cursor-not-allowed opacity-35"
                    : "active:scale-95"
                } ${
                  isSelected
                    ? "bg-white/[0.09] ring-1 ring-orange-500/70"
                    : "hover:bg-white/[0.04]"
                }`}
              >
                <span
                  className={`text-[10px] font-medium ${
                    day.isToday ? "text-orange-400" : "text-zinc-500"
                  }`}
                >
                  {day.dayShort}
                </span>
                <span
                  className={`mt-1 text-sm font-semibold tabular-nums ${
                    isSelected ? "text-white" : "text-zinc-300"
                  }`}
                >
                  {day.dayNumber}
                </span>
                <div className="mt-1.5 flex h-4 items-center justify-center">
                  {dayCompleted ? (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-orange-500 text-black">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  ) : dayFrozen ? (
                    <span className="text-[11px] leading-none" title="Заморожен">
                      ❄️
                    </span>
                  ) : dayPartial ? (
                    <span className="h-2 w-2 rounded-full bg-orange-400/70" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-zinc-700" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Habits Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-semibold text-zinc-100">
              {isTodaySelected ? "Привычки на сегодня" : "Привычки за день"}
            </h2>
            <span className="rounded-full border border-white/[0.08] bg-[#16161a] px-2.5 py-0.5 text-xs font-medium text-zinc-400 tabular-nums">
              {completedCount}/{totalHabits}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHapticImpact("light");
              setIsAdding((prev) => !prev);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#16161a] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-orange-500/40 hover:text-white active:scale-95"
          >
            {isAdding ? (
              <>
                <X className="h-3.5 w-3.5" />
                Отмена
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5 text-orange-400" />
                Добавить
              </>
            )}
          </button>
        </div>

        {/* Daily Progress Bar */}
        <div className="space-y-1.5">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isSelectedDayDone
                  ? "bg-gradient-to-r from-orange-500 to-amber-400"
                  : "bg-orange-500/80"
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          {isSelectedDayDone && (
            <p className="text-xs font-medium text-orange-400">
              🔥 Все привычки выполнены — огонёк засчитан!
            </p>
          )}
        </div>

        {/* Freeze CTA for uncompleted past day */}
        {!isTodaySelected &&
          !isSelectedDayDone &&
          !isSelectedDayFrozen &&
          state.freezes > 0 && (
            <button
              type="button"
              onClick={() => onFreezeDay(activeDateKey)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs font-medium text-sky-300 transition-colors hover:bg-sky-500/15 active:scale-[0.98]"
            >
              <Snowflake className="h-4 w-4" />
              Использовать заморозку (❄️) для {activeDateKey}
            </button>
          )}

        {/* Inline Add Habit Form */}
        {isAdding && (
          <form
            onSubmit={handleSubmitHabit}
            className="space-y-3 rounded-2xl border border-orange-500/30 bg-[#16161a] p-3.5"
          >
            <div className="flex flex-wrap gap-1.5">
              {EMOJI_PRESETS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    triggerHapticSelection();
                    setNewEmoji(emoji);
                  }}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg text-base transition-all ${
                    newEmoji === emoji
                      ? "bg-orange-500/20 ring-1 ring-orange-500"
                      : "bg-white/[0.04] hover:bg-white/[0.08]"
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Например: Пробежка 5 км"
                maxLength={60}
                autoFocus
                className="min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-[#0e0e10] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-orange-500/60 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!newTitle.trim()}
                className="shrink-0 rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-black transition-opacity hover:bg-orange-400 disabled:opacity-40 active:scale-95"
              >
                Создать
              </button>
            </div>
          </form>
        )}

        {/* Habit List */}
        {state.habits.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.1] bg-[#16161a]/60 px-4 py-8 text-center">
            <p className="text-sm text-zinc-400">Список привычек пуст</p>
            <p className="mt-1 text-xs text-zinc-600">
              Нажми «Добавить», чтобы создать свою первую привычку.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {state.habits.map((habit) => {
              const isChecked = completedIds.includes(habit.id);

              return (
                <li
                  key={habit.id}
                  className={`group flex items-center gap-3 rounded-2xl border px-3.5 py-3 transition-all ${
                    isChecked
                      ? "border-orange-500/25 bg-orange-500/[0.06]"
                      : "border-white/[0.07] bg-[#16161a] hover:border-white/[0.14]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleHabit(habit.id, activeDateKey)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left active:scale-[0.99]"
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${
                        isChecked
                          ? "border-orange-500 bg-orange-500 text-black"
                          : "border-zinc-600 bg-transparent text-transparent"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>

                    <span className="text-lg leading-none" aria-hidden="true">
                      {habit.emoji}
                    </span>

                    <span
                      className={`truncate text-sm font-medium transition-colors ${
                        isChecked
                          ? "text-zinc-400 line-through decoration-zinc-600"
                          : "text-zinc-100"
                      }`}
                    >
                      {habit.title}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteHabit(habit.id)}
                    aria-label={`Удалить привычку ${habit.title}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-zinc-600 transition-colors hover:bg-red-500/10 hover:text-red-400 active:scale-90"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
