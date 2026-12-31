const GREGORIAN: Record<string, string> = {
  Jan: "Ocak", Feb: "Şubat", Mar: "Mart", Apr: "Nisan", May: "Mayıs", Jun: "Haziran",
  Jul: "Temmuz", Aug: "Ağustos", Sep: "Eylül", Oct: "Ekim", Nov: "Kasım", Dec: "Aralık",
};

const HIJRI = [
  "Muharrem", "Safer", "Rebiülevvel", "Rebiülahir", "Cemaziyelevvel", "Cemaziyelahir",
  "Recep", "Şaban", "Ramazan", "Şevval", "Zilkade", "Zilhicce",
];

/** Vakit servisinin "27 Dec 2026" biçimini Türkçeleştirir. */
export const formatGregorianLabel = (readable?: string | null): string =>
  (readable ?? "").replace(/[A-Za-z]{3,}/, (month) => GREGORIAN[month.slice(0, 3)] ?? month);

/** Vakit servisinin "18-07-1448" biçimini "18 Recep 1448" yapar. */
export const formatHijriLabel = (date?: string | null): string => {
  const match = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(date ?? "");
  const month = match && HIJRI[Number(match[2]) - 1];
  return match && month ? `${Number(match[1])} ${month} ${match[3]}` : date ?? "";
};
