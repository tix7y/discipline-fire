"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import { HABIT_PRESETS, type HabitPreset } from "@/lib/presets";
import { triggerHapticImpact } from "@/lib/telegram";

interface OnboardingModalProps {
  firstName: string;
  onSelectPreset: (preset: HabitPreset) => void;
  onSkip: () => void;
}

export function OnboardingModal({
  firstName,
  onSelectPreset,
  onSkip,
}: OnboardingModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-[#0e0e10]/95 px-4 py-6 backdrop-blur-md sm:items-center">
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-white/[0.08] bg-[#16161a] p-5 shadow-2xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-[11px] font-medium text-orange-300">
            <Sparkles className="h-3.5 w-3.5" />
            Быстрый старт
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white">
            Добро пожаловать, {firstName}
          </h2>
          <p className="text-xs leading-relaxed text-zinc-400">
            Выбери готовый набор привычек под свою цель — позже его можно
            изменить или дополнить.
          </p>
        </div>

        <div className="space-y-3">
          {HABIT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                triggerHapticImpact("medium");
                onSelectPreset(preset);
              }}
              className={`group w-full rounded-2xl border bg-[#0e0e10] p-4 text-left transition-all active:scale-[0.98] ${preset.accentClass}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-xl leading-none" aria-hidden="true">
                    {preset.badgeEmoji}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-zinc-100">
                      {preset.title}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      {preset.subtitle}
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-zinc-600 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-200" />
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {preset.habits.map((h) => (
                  <span
                    key={h.title}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.06] bg-[#16161a] px-2 py-1 text-[11px] text-zinc-300"
                  >
                    <span>{h.emoji}</span>
                    <span>{h.title}</span>
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHapticImpact("light");
            onSkip();
          }}
          className="w-full rounded-xl py-2.5 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-300"
        >
          Оставить стандартный список
        </button>
      </div>
    </div>
  );
}
