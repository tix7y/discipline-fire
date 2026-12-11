import type { Habit } from "./types";

export interface HabitPreset {
  id: "monk" | "sport" | "focus";
  title: string;
  subtitle: string;
  badgeEmoji: string;
  accentClass: string;
  habits: Array<{ title: string; emoji: string }>;
}

export const HABIT_PRESETS: HabitPreset[] = [
  {
    id: "monk",
    title: "Режим монаха",
    subtitle: "Жёсткая самодисциплина и контроль внимания",
    badgeEmoji: "🕯️",
    accentClass: "border-orange-500/35 hover:border-orange-400/70",
    habits: [
      { title: "Подъём в 6:00", emoji: "⏰" },
      { title: "Холодный душ", emoji: "🧊" },
      { title: "Без соцсетей до 12:00", emoji: "📵" },
      { title: "Чтение 30 минут", emoji: "📖" },
    ],
  },
  {
    id: "sport",
    title: "Спорт и здоровье",
    subtitle: "Энергия, тело и стабильный режим сна",
    badgeEmoji: "💪",
    accentClass: "border-emerald-500/30 hover:border-emerald-400/70",
    habits: [
      { title: "Выпить 2 л воды", emoji: "💧" },
      { title: "Тренировка 40 мин", emoji: "🏋️" },
      { title: "10 000 шагов", emoji: "👟" },
      { title: "Сон до 23:00", emoji: "🌙" },
    ],
  },
  {
    id: "focus",
    title: "Фокус на проекте",
    subtitle: "Продуктивность и движение к главной цели",
    badgeEmoji: "🚀",
    accentClass: "border-sky-500/30 hover:border-sky-400/70",
    habits: [
      { title: "Глубокая работа 2 часа", emoji: "💻" },
      { title: "Утро без прокрастинации", emoji: "🎯" },
      { title: "Главная задача до обеда", emoji: "⚡" },
      { title: "Итоги дня в заметках", emoji: "📝" },
    ],
  },
];

export function buildHabitsFromPreset(preset: HabitPreset): Habit[] {
  const now = new Date().toISOString();
  return preset.habits.map((item, idx) => ({
    id: `habit-${preset.id}-${idx}-${Date.now()}`,
    title: item.title,
    emoji: item.emoji,
    createdAt: now,
  }));
}
