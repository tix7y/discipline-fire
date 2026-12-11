"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toDateKey } from "@/lib/dates";
import {
  fireCelebrationConfetti,
  playDayCompleteSound,
  playTapSound,
} from "@/lib/effects";
import { buildHabitsFromPreset, type HabitPreset } from "@/lib/presets";
import {
  createInitialState,
  loadTrackerState,
  reconcileStreakForDate,
  saveTrackerState,
} from "@/lib/storage";
import {
  createDuelInSupabase,
  fetchDuelBundle,
  findLatestDuelForUser,
  joinDuelByStartParam,
  subscribeToDuelRealtime,
  syncUserToSupabase,
} from "@/lib/supabase";
import {
  initTelegramApp,
  triggerHapticImpact,
  triggerHapticNotification,
} from "@/lib/telegram";
import type { DuelBundle, TabId, TelegramUser, TrackerState } from "@/lib/types";
import { BottomNav } from "./BottomNav";
import { DayCompletedModal } from "./DayCompletedModal";
import { DuelsTab } from "./DuelsTab";
import { HomeTab } from "./HomeTab";
import { OnboardingModal } from "./OnboardingModal";
import { ProfileTab } from "./ProfileTab";

const DEFAULT_USER: TelegramUser = {
  id: 900000001,
  firstName: "Атлет",
  username: "discipline_user",
  isTelegramEnv: false,
};

export function DisciplineApp() {
  const [activeTab, setActiveTab] = useState<TabId>("home");
  const [state, setState] = useState<TrackerState>(() => createInitialState());
  const [user, setUser] = useState<TelegramUser>(DEFAULT_USER);
  const [isReady, setIsReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showDayCompleteModal, setShowDayCompleteModal] = useState(false);

  const [duelBundle, setDuelBundle] = useState<DuelBundle | null>(null);
  const [dbError, setDbError] = useState<string | null>(null);
  const [isCreatingDuel, setIsCreatingDuel] = useState(false);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  const refreshDuelBundle = useCallback(async (duelId: string) => {
    const { bundle, error } = await fetchDuelBundle(duelId);
    if (error) {
      setDbError(error);
    } else {
      setDbError(null);
    }
    if (bundle) {
      setDuelBundle(bundle);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const loadedState = loadTrackerState();
      const { user: tgUser, startParam } = await initTelegramApp();
      if (!active) return;

      setState(loadedState);
      setUser(tgUser);
      setIsReady(true);

      // Sync user profile and today's progress to Supabase
      const syncRes = await syncUserToSupabase(tgUser, loadedState);
      if (!active) return;
      if (!syncRes.ok && syncRes.error && syncRes.error !== "Supabase not configured") {
        setDbError(syncRes.error);
      }

      // Handle duel invite deep-link (?startapp=duel_...)
      let resolvedDuelId = loadedState.activeDuelId;

      if (startParam && startParam.startsWith("duel_")) {
        const joinRes = await joinDuelByStartParam(startParam, tgUser.id);
        if (!active) return;
        if (joinRes.error) {
          setDbError(joinRes.error);
        }
        if (joinRes.duel) {
          resolvedDuelId = joinRes.duel.id;
          const updatedState: TrackerState = {
            ...loadedState,
            activeDuelId: resolvedDuelId,
          };
          setState(updatedState);
          saveTrackerState(updatedState);
          setActiveTab("duels");
          if (joinRes.joined) {
            triggerHapticNotification("success");
            showToast("⚔️ Дуэль принята! Прогресс синхронизирован");
          }
        }
      } else if (!resolvedDuelId) {
        const latestDuel = await findLatestDuelForUser(tgUser.id);
        if (!active) return;
        if (latestDuel) {
          resolvedDuelId = latestDuel.id;
          const updatedState: TrackerState = {
            ...loadedState,
            activeDuelId: resolvedDuelId,
          };
          setState(updatedState);
          saveTrackerState(updatedState);
        }
      }

      if (resolvedDuelId) {
        await refreshDuelBundle(resolvedDuelId);
      }
    }

    void bootstrap();

    return () => {
      active = false;
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [refreshDuelBundle, showToast]);

  // Real-time subscription for active duel and both participants
  useEffect(() => {
    const duelId = state.activeDuelId;
    if (!isReady || !duelId) return;

    const challengerId = duelBundle?.duel.challenger_id ?? user.id;
    const opponentId = duelBundle?.duel.opponent_id ?? null;

    const unsubscribe = subscribeToDuelRealtime(
      duelId,
      challengerId,
      opponentId,
      () => {
        void refreshDuelBundle(duelId);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [
    isReady,
    state.activeDuelId,
    duelBundle?.duel.challenger_id,
    duelBundle?.duel.opponent_id,
    user.id,
    refreshDuelBundle,
  ]);

  const commitState = useCallback(
    (next: TrackerState) => {
      setState(next);
      saveTrackerState(next);
      void syncUserToSupabase(user, next).then((res) => {
        if (!res.ok && res.error && res.error !== "Supabase not configured") {
          setDbError(res.error);
        }
      });
    },
    [user]
  );

  const handleToggleHabit = (habitId: string, dateKey: string) => {
    const todayKey = toDateKey(new Date());
    const currentCompleted = state.completions[dateKey] ?? [];
    const exists = currentCompleted.includes(habitId);

    const updatedCompleted = exists
      ? currentCompleted.filter((id) => id !== habitId)
      : [...currentCompleted, habitId];

    const draft: TrackerState = {
      ...state,
      completions: {
        ...state.completions,
        [dateKey]: updatedCompleted,
      },
    };

    const { nextState, justCompletedAll } = reconcileStreakForDate(
      draft,
      dateKey
    );

    if (justCompletedAll && dateKey === todayKey) {
      triggerHapticNotification("success");
      playDayCompleteSound();
      void fireCelebrationConfetti();
      setShowDayCompleteModal(true);
    } else if (justCompletedAll) {
      triggerHapticNotification("success");
      playDayCompleteSound();
      showToast("🔥 День закрыт! Ударный режим +1");
    } else {
      triggerHapticImpact("light");
      playTapSound(!exists);
    }

    commitState(nextState);
  };

  const handleAddHabit = (title: string, emoji: string) => {
    const newHabit = {
      id: `habit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      emoji,
      createdAt: new Date().toISOString(),
    };

    const draft: TrackerState = {
      ...state,
      habits: [...state.habits, newHabit],
    };

    const { nextState } = reconcileStreakForDate(draft, toDateKey(new Date()));
    triggerHapticImpact("medium");
    showToast("Привычка добавлена");
    commitState(nextState);
  };

  const handleDeleteHabit = (habitId: string) => {
    const cleanedCompletions: Record<string, string[]> = {};
    for (const [dateKey, ids] of Object.entries(state.completions)) {
      cleanedCompletions[dateKey] = ids.filter((id) => id !== habitId);
    }

    const draft: TrackerState = {
      ...state,
      habits: state.habits.filter((h) => h.id !== habitId),
      completions: cleanedCompletions,
    };

    const { nextState, justCompletedAll } = reconcileStreakForDate(
      draft,
      toDateKey(new Date())
    );

    if (justCompletedAll) {
      triggerHapticNotification("success");
      playDayCompleteSound();
      void fireCelebrationConfetti();
      setShowDayCompleteModal(true);
    } else {
      triggerHapticImpact("light");
    }

    commitState(nextState);
  };

  const handleFreezeDay = (dateKey: string) => {
    if (state.freezes <= 0 || state.frozenDates.includes(dateKey)) return;

    const nextState: TrackerState = {
      ...state,
      freezes: state.freezes - 1,
      frozenDates: [...state.frozenDates, dateKey],
    };

    triggerHapticNotification("success");
    showToast(`❄️ День ${dateKey} заморожен`);
    commitState(nextState);
  };

  const handleSelectPreset = (preset: HabitPreset) => {
    const presetHabits = buildHabitsFromPreset(preset);
    const nextState: TrackerState = {
      ...state,
      habits: presetHabits,
      completions: {},
      hasCompletedOnboarding: true,
    };
    triggerHapticNotification("success");
    playTapSound(true);
    showToast(`Набор «${preset.title}» активирован`);
    commitState(nextState);
  };

  const handleSkipOnboarding = () => {
    commitState({
      ...state,
      hasCompletedOnboarding: true,
    });
  };

  const handleCreateDuel = async (): Promise<string> => {
    setIsCreatingDuel(true);
    const shortRand = Math.random().toString(36).slice(2, 6);
    const newDuelId = `duel_${user.id}_${shortRand}`;

    try {
      await syncUserToSupabase(user, state);
      const { duel, error } = await createDuelInSupabase(newDuelId, user.id);
      if (error) {
        setDbError(error);
      } else {
        setDbError(null);
      }

      const nextState: TrackerState = {
        ...state,
        activeDuelId: duel?.id ?? newDuelId,
      };
      commitState(nextState);
      await refreshDuelBundle(duel?.id ?? newDuelId);
      return duel?.id ?? newDuelId;
    } finally {
      setIsCreatingDuel(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#0e0e10] text-zinc-100">
      <main className="mx-auto max-w-md px-4 pt-4 pb-28">
        {!isReady ? (
          <div className="space-y-4 pt-2 animate-pulse">
            <div className="h-12 w-44 rounded-2xl bg-[#16161a]" />
            <div className="grid grid-cols-2 gap-3">
              <div className="h-28 rounded-2xl bg-[#16161a]" />
              <div className="h-28 rounded-2xl bg-[#16161a]" />
            </div>
            <div className="h-24 rounded-2xl bg-[#16161a]" />
            <div className="space-y-2">
              <div className="h-14 rounded-2xl bg-[#16161a]" />
              <div className="h-14 rounded-2xl bg-[#16161a]" />
              <div className="h-14 rounded-2xl bg-[#16161a]" />
            </div>
          </div>
        ) : (
          <>
            {activeTab === "home" && (
              <HomeTab
                state={state}
                user={user}
                onToggleHabit={handleToggleHabit}
                onAddHabit={handleAddHabit}
                onDeleteHabit={handleDeleteHabit}
                onFreezeDay={handleFreezeDay}
              />
            )}
            {activeTab === "duels" && (
              <DuelsTab
                user={user}
                state={state}
                duelBundle={duelBundle}
                dbError={dbError}
                isCreatingDuel={isCreatingDuel}
                onCreateDuel={handleCreateDuel}
              />
            )}
            {activeTab === "profile" && <ProfileTab user={user} state={state} />}
          </>
        )}
      </main>

      {isReady && !state.hasCompletedOnboarding && (
        <OnboardingModal
          firstName={user.firstName}
          onSelectPreset={handleSelectPreset}
          onSkip={handleSkipOnboarding}
        />
      )}

      {showDayCompleteModal && (
        <DayCompletedModal
          streak={state.streak}
          completedCount={state.habits.length}
          onClose={() => setShowDayCompleteModal(false)}
        />
      )}

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-22 z-50 flex justify-center px-4">
          <div className="rounded-full border border-white/15 bg-[#1c1c21]/95 px-4 py-2 text-xs font-medium text-zinc-100 shadow-lg backdrop-blur-md">
            {toast}
          </div>
        </div>
      )}

      <BottomNav activeTab={activeTab} onChange={setActiveTab} />
    </div>
  );
}
