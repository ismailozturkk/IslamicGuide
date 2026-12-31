/**
 * Türkçe büyük harf ("i" → "İ"). `textTransform: "uppercase"` telefonun dilini
 * kullandığı için Türkçe olmayan cihazlarda "DENEYIMI" gibi yazımlar üretiyordu.
 */
export const trUpper = (text?: string | null): string =>
  (text ?? "").toLocaleUpperCase("tr-TR");
