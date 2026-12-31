/**
 * Widget ve bildirimlerden gelen kısa bağlantılar (islamicguide://prayer-times,
 * .../qibla, .../tesbih) bir ekran yolu değildir. expo-router bunları yol sanıp
 * "Unmatched Route" sayfası açıyordu; yönlendirmeyi app/_layout.tsx yapar.
 */
const EXTERNAL_TARGETS = ["prayer-times", "qibla", "tesbih"];

export function redirectSystemPath({
  path,
  initial,
}: {
  path: string;
  initial: boolean;
}): string | null {
  const target = path
    .replace(/^[a-z][a-z0-9+.-]*:\/\//i, "")
    .replace(/^\/+/, "")
    .split(/[/?#]/)[0];
  if (!EXTERNAL_TARGETS.includes(target)) return path;
  // Soğuk açılışta normal giriş akışı çalışsın; uygulama açıkken yerinde kal.
  return initial ? "/" : null;
}
