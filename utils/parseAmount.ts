/**
 * Kullanıcının yazdığı tutarı sayıya çevirir (Türkçe biçim dahil).
 *   "1.234,56" → 1234.56   "1,5" → 1.5   "10.000" → 10000   "10.5" → 10.5
 * parseFloat tek başına "10.000"i 10, "1,5"i 1 okuyordu.
 */
export function parseAmount(input: string | null | undefined): number {
  let text = (input ?? "").replace(/[^\d.,]/g, "");
  if (/^\d{1,3}(,\d{3}){2,}$/.test(text)) {
    text = text.replace(/,/g, ""); // 1,234,567
  } else if (text.includes(",")) {
    // Son ayraç ondalıktır, diğeri binliktir.
    text =
      text.lastIndexOf(",") > text.lastIndexOf(".")
        ? text.replace(/\./g, "").replace(/,(?=.*,)/g, "").replace(",", ".")
        : text.replace(/,/g, "");
  } else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(text)) {
    text = text.replace(/\./g, "");
  }
  const value = parseFloat(text);
  return Number.isFinite(value) ? value : 0;
}
