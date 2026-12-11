import { toDateKey } from "./dates";
import type { Habit, TrackerState } from "./types";

const STORAGE_KEY = "discipline_fire_tracker_v1";

const DEFAULT_HABITS: Habit[] = [
  {
    id: "habit-water",
    title: "Выпить 2 л воды",
    emoji: "💧",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "habit-workout",
    title: "Тренировка 30 мин",
    emoji: "⚡",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "habit-read",
    title: "Чтение 20 минут",
    emoji: "📖",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "habit-focus",
    title: "Глубокий фокус 1 час",
    emoji: "🎯",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

export function createInitialState(): TrackerState {
  return {
    habits: DEFAULT_HABITS,
    completions: {},
    streak: 0,
    streakDates: [],
    freezes: 2,
    frozenDates: [],
    hasCompletedOnboarding: false,
    activeDuelId: null,
  };
}

export function loadTrackerState(): TrackerState {
  if (typeof window === "undefined") {
    return createInitialState();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialState();
    }

    const parsed = JSON.parse(raw) as Partial<TrackerState>;
    return {
      habits: Array.isArray(parsed.habits) ? parsed.habits : DEFAULT_HABITS,
      completions:
        parsed.completions && typeof parsed.completions === "object"
          ? parsed.completions
          : {},
      streak: typeof parsed.streak === "number" ? Math.max(0, parsed.streak) : 0,
      streakDates: Array.isArray(parsed.streakDates) ? parsed.streakDates : [],
      freezes: typeof parsed.freezes === "number" ? Math.max(0, parsed.freezes) : 2,
      frozenDates: Array.isArray(parsed.frozenDates) ? parsed.frozenDates : [],
      hasCompletedOnboarding:
        typeof parsed.hasCompletedOnboarding === "boolean"
          ? parsed.hasCompletedOnboarding
          : true,
      activeDuelId:
        typeof parsed.activeDuelId === "string" ? parsed.activeDuelId : null,
    };
  } catch {
    return createInitialState();
  }
}

export function saveTrackerState(state: TrackerState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function isDayFullyCompleted(
  state: TrackerState,
  dateKey: string
): boolean {
  if (state.habits.length === 0) return false;
  const completed = state.completions[dateKey] ?? [];
  return state.habits.every((habit) => completed.includes(habit.id));
}

/**
 * Keeps `streak` and `streakDates` synchronized when habits or completions
 * change for `dateKey` (defaults to today).
 */
export function reconcileStreakForDate(
  state: TrackerState,
  dateKey = toDateKey(new Date())
): { nextState: TrackerState; justCompletedAll: boolean } {
  const allDone = isDayFullyCompleted(state, dateKey);
  const alreadyCredited = state.streakDates.includes(dateKey);

  if (allDone && !alreadyCredited) {
    return {
      justCompletedAll: true,
      nextState: {
        ...state,
        streak: state.streak + 1,
        streakDates: [...state.streakDates, dateKey],
      },
    };
  }

  if (!allDone && alreadyCredited) {
    return {
      justCompletedAll: false,
      nextState: {
        ...state,
        streak: Math.max(0, state.streak - 1),
        streakDates: state.streakDates.filter((d) => d !== dateKey),
      },
    };
  }

  return {
    justCompletedAll: false,
    nextState: state,
  };
}
