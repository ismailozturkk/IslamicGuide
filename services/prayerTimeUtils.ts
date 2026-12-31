export interface PrayerTimes {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
  [key: string]: string;
}

/** "05:07", "5:07 (+03)" gibi değerlerden saat/dakika çıkarır; geçersizse null. */
export function parseTimeParts(
  timeStr?: string,
): { hours: number; minutes: number } | null {
  const match = timeStr?.match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;

  return { hours, minutes };
}

/**
 * Cuma günleri öğle vakti Cuma namazıdır. [date] vaktin KENDİ tarihidir
 * ("bugün" değil) — ör. perşembe yatsıdan sonraki İmsak cumaya aittir.
 */
export function isJumuahPrayer(prayerKey: string, date: Date = new Date()): boolean {
  return prayerKey === "Dhuhr" && date.getDay() === 5;
}

/** Geçerli değeri "HH:mm" biçimine çevirir; geçersizse "--:--". */
export function formatPrayerTime(timeStr?: string): string {
  const parts = parseTimeParts(timeStr);
  if (!parts) return "--:--";
  return `${String(parts.hours).padStart(2, "0")}:${String(parts.minutes).padStart(2, "0")}`;
}
