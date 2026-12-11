export type TabId = "home" | "duels" | "profile";

export interface Habit {
  id: string;
  title: string;
  emoji: string;
  createdAt: string;
}

export interface TrackerState {
  habits: Habit[];
  /** Map of local date key ("YYYY-MM-DD") to completed habit IDs */
  completions: Record<string, string[]>;
  /** Current fire streak counter */
  streak: number;
  /** Date keys for which all habits were completed and streak was incremented */
  streakDates: string[];
  /** Available streak freezes */
  freezes: number;
  /** Date keys protected by a freeze */
  frozenDates: string[];
  /** Whether the user has chosen an initial habit preset */
  hasCompletedOnboarding: boolean;
  /** Active duel id stored locally */
  activeDuelId: string | null;
}

export interface TelegramUser {
  id: number;
  firstName: string;
  lastName?: string;
  username?: string;
  photoUrl?: string;
  isTelegramEnv: boolean;
}

export interface TelegramInitResult {
  user: TelegramUser;
  startParam: string | null;
}

export interface WeekDayInfo {
  dateKey: string;
  dayShort: string;
  dayNumber: number;
  isToday: boolean;
  isFuture: boolean;
}

export interface MonthDayCell {
  dateKey: string | null;
  dayNumber: number | null;
  isToday: boolean;
  isFuture: boolean;
}

export interface SupabaseUserRow {
  telegram_id: number;
  first_name: string;
  last_name: string | null;
  username: string | null;
  photo_url: string | null;
  streak: number;
  freezes: number;
  today_completed: number;
  today_total: number;
  today_date: string;
  completed_habits_today: string[];
  updated_at: string;
}

export interface SupabaseDuelRow {
  id: string;
  challenger_id: number;
  opponent_id: number | null;
  duration_days: number;
  status: "pending" | "active" | "finished";
  challenger_score: number;
  opponent_score: number;
  created_at: string;
  started_at: string | null;
}

export interface DuelBundle {
  duel: SupabaseDuelRow;
  challenger: SupabaseUserRow | null;
  opponent: SupabaseUserRow | null;
}
