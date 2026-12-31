/**
 * Türkçe arama metni sadeleştirme: büyük/küçük harf, şapka, noktalama ve kesme
 * işareti farklarını yok sayar. "enam" → "En‘âm", "suara" → "Şu‘arâ" bulunur.
 */
export function normalizeSearch(text?: string | null): string {
  return (text ?? "")
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/['’‘`´]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
