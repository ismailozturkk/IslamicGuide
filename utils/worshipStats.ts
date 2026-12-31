import { toDateKey } from "@/utils/dateKey";

/**
 * Kesintisiz "5 vakit tam" gün serisi. Bugün henüz bitmediği için eksikse seri
 * bozulmuş sayılmaz: dünden geriye doğru sayılır, bugün tamamlanınca eklenir.
 */
export function calcPrayerStreak(history: Record<string, number[]>): number {
  const isFull = (d: Date) => (history[toDateKey(d)] ?? []).length === 5;
  const day = new Date();
  if (!isFull(day)) day.setDate(day.getDate() - 1);
  let streak = 0;
  while (isFull(day)) {
    streak++;
    day.setDate(day.getDate() - 1);
  }
  return streak;
}
