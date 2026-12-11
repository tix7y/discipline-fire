import type { MonthDayCell, WeekDayInfo } from "./types";

const WEEKDAY_SHORT_RU = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"] as const;

const MONTHS_RU = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
] as const;

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getStartOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Returns the 7 days (Mon..Sun) of the week containing `referenceDate`.
 */
export function getCurrentWeekDays(referenceDate = new Date()): WeekDayInfo[] {
  const today = getStartOfDay(referenceDate);
  const todayKey = toDateKey(today);

  // JS getDay(): 0 = Sun, 1 = Mon ... 6 = Sat -> convert to 0 = Mon ... 6 = Sun
  const mondayOffset = (today.getDay() + 6) % 7;
  const monday = new Date(today);
  monday.setDate(today.getDate() - mondayOffset);

  return WEEKDAY_SHORT_RU.map((dayShort, index) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + index);
    const dateKey = toDateKey(d);
    return {
      dateKey,
      dayShort,
      dayNumber: d.getDate(),
      isToday: dateKey === todayKey,
      isFuture: d.getTime() > today.getTime(),
    };
  });
}

/**
 * Returns the calendar grid (Mon..Sun columns) for the month of `referenceDate`.
 */
export function getCurrentMonthGrid(referenceDate = new Date()): {
  monthLabel: string;
  weekdayLabels: readonly string[];
  cells: MonthDayCell[];
  daysInMonth: number;
} {
  const today = getStartOfDay(referenceDate);
  const todayKey = toDateKey(today);
  const year = today.getFullYear();
  const month = today.getMonth();

  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadingEmpty = (firstDay.getDay() + 6) % 7;

  const cells: MonthDayCell[] = [];

  for (let i = 0; i < leadingEmpty; i += 1) {
    cells.push({
      dateKey: null,
      dayNumber: null,
      isToday: false,
      isFuture: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const d = new Date(year, month, day);
    const dateKey = toDateKey(d);
    cells.push({
      dateKey,
      dayNumber: day,
      isToday: dateKey === todayKey,
      isFuture: d.getTime() > today.getTime(),
    });
  }

  return {
    monthLabel: `${MONTHS_RU[month]} ${year}`,
    weekdayLabels: WEEKDAY_SHORT_RU,
    cells,
    daysInMonth,
  };
}
