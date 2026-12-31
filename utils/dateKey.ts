/**
 * Yerel saat dilimine göre "YYYY-MM-DD" gün anahtarı.
 *
 * `date.toISOString().split("T")[0]` UTC gününü verir: Türkiye'de 00:00–03:00
 * arasında bir ÖNCEKİ günü döndürür ve günlük sayaç/takip kayıtlarını yanlış
 * güne yazar. "Bugün" gereken her yerde bu fonksiyon kullanılmalıdır.
 */
export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** "YYYY-MM-DD" anahtarını yerel gece yarısı olarak çözer (UTC kaymadan). */
export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
