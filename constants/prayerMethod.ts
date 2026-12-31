// Konuma göre namaz vakti hesaplama yöntemi (otomatik mod) seçimi.
//
// Birincil kaynak: ülke ISO kodu (ters coğrafi koddan). İkincil: konum adı
// metni (eski sezgisel eşleştirme). Hiçbiri eşleşmezse null döner ve çağıran
// taraf mevcut/seçili yöntemi korur.

// Aladhan yöntem id'leri:
//  0 Caferi · 1 Karachi · 2 ISNA · 3 Muslim World League · 4 Umm Al-Qura
//  5 Egypt · 7 Tehran · 8 Gulf · 9 Kuwait · 10 Qatar · 11 Singapore
//  12 France · 13 Turkey/Diyanet · 14 Russia · 15 Moonsighting
//  16 Dubai · 17 JAKIM · 18 Tunisia · 19 Algeria · 20 Kemenag
//  21 Morocco · 22 Portugal · 23 Jordan · 99 Custom

export const CALCULATION_METHOD_DESCRIPTIONS: Record<number, string> = {
  0: "Caferi/Şii İsnâaşerî hesaplaması; Kum merkezli Leva Institute",
  1: "Pakistan, Hindistan, Bangladeş ve Güney Asya için Karachi yöntemi",
  2: "ABD ve Kanada için Islamic Society of North America",
  3: "Avrupa, Uzak Doğu ve genel kullanım için Muslim World League",
  4: "Suudi Arabistan ve Mekke çevresi için Umm Al-Qura",
  5: "Mısır merkezli; Afrika, Suriye, Irak ve Lübnan bölgelerinde yaygın",
  7: "İran için Tahran Üniversitesi Jeofizik Enstitüsü",
  8: "Körfez ülkeleri için genel yöntem",
  9: "Kuveyt için resmi yerel hesaplama",
  10: "Katar için resmi yerel hesaplama",
  11: "Singapur için Majlis Ugama Islam Singapura",
  12: "Fransa için Union des Organisations Islamiques de France",
  13: "Türkiye için Diyanet İşleri Başkanlığı",
  14: "Rusya Müslümanları Ruhani İdaresi",
  15: "Dünya geneli hilal gözlemi yaklaşımı",
  16: "Birleşik Arap Emirlikleri/Dubai için yerel yöntem",
  17: "Malezya için JAKIM yöntemi",
  18: "Tunus için yerel hesaplama",
  19: "Cezayir için yerel hesaplama",
  20: "Endonezya için Kementerian Agama yöntemi",
  21: "Fas için yerel hesaplama",
  22: "Portekiz/Lizbon İslam Toplumu yöntemi",
  23: "Ürdün Evkaf Bakanlığı yöntemi",
  99: "Özel hesaplama; varsayılan 15° imsak ve 15° yatsı açılarıyla kullanılır",
};

const COUNTRY_METHOD: Record<string, number> = {
  tr: 13,
  // Arabistan Yarımadası
  sa: 4,
  ye: 4,
  // Körfez
  ae: 16,
  bh: 8,
  om: 8,
  kw: 9,
  qa: 10,
  // Güney Asya
  pk: 1,
  bd: 1,
  in: 1,
  af: 1,
  lk: 1,
  // İran
  ir: 7,
  // Güneydoğu Asya
  sg: 11,
  my: 17,
  bn: 17,
  id: 20,
  // Avrupa otoriteleri
  fr: 12,
  ru: 14,
  pt: 22,
  // Kuzey Amerika
  us: 2,
  ca: 2,
  // Afrika + Levant
  eg: 5,
  sy: 5,
  lb: 5,
  iq: 5,
  ly: 5,
  sd: 5,
  so: 5,
  tn: 18,
  dz: 19,
  ma: 21,
  jo: 23,
  ps: 23,
  ng: 5,
  et: 5,
  ke: 5,
  tz: 5,
  sn: 5,
  ml: 5,
  ne: 5,
  td: 5,
  mr: 5,
};

const EUROPE = new Set([
  "gb", "de", "nl", "be", "at", "ch", "it", "es", "pt", "se", "no", "dk",
  "fi", "ie", "pl", "cz", "sk", "hu", "ro", "bg", "gr", "hr", "si", "rs",
  "ba", "mk", "al", "ua", "by", "lt", "lv", "ee", "lu", "is", "md", "cy",
]);

const FAR_EAST = new Set(["jp", "cn", "kr", "kp", "tw", "hk", "mn"]);

/** Ülke ISO koduna (alpha-2) göre yöntem; eşleşme yoksa null. */
export function methodForCountryCode(code?: string | null): number | null {
  if (!code) return null;
  const c = code.trim().toLowerCase();
  if (!c) return null;
  if (COUNTRY_METHOD[c] != null) return COUNTRY_METHOD[c];
  if (EUROPE.has(c) || FAR_EAST.has(c)) return 3;
  return null;
}

// Ülke/şehir adı → ülke kodu. Yalnızca adın TAMAMI eşleşir: önceki alt dize
// araması ("…, sa") "Manisa, Saruhanlı"yı Suudi Arabistan, "Eskişehir,
// Mahmudiye"yi Fas sanıp yanlış hesaplama yöntemine geçiriyordu.
const PLACE_COUNTRY: Record<string, string> = {
  turkey: "tr", türkiye: "tr", istanbul: "tr", ankara: "tr", izmir: "tr",
  bursa: "tr", antalya: "tr", konya: "tr",
  makkah: "sa", mecca: "sa", mekke: "sa", medina: "sa", medine: "sa",
  "saudi arabia": "sa", "suudi arabistan": "sa",
  dubai: "ae", "abu dhabi": "ae", "united arab emirates": "ae",
  "birleşik arap emirlikleri": "ae",
  karachi: "pk", pakistan: "pk", bangladesh: "bd", bangladeş: "bd",
  india: "in", hindistan: "in",
  "united states": "us", canada: "ca", kanada: "ca",
  egypt: "eg", mısır: "eg", cairo: "eg", kahire: "eg",
  syria: "sy", suriye: "sy", lebanon: "lb", lübnan: "lb", iraq: "iq", irak: "iq",
  iran: "ir", tehran: "ir", tahran: "ir",
  bahrain: "bh", bahreyn: "bh", oman: "om", umman: "om",
  kuwait: "kw", kuveyt: "kw", qatar: "qa", katar: "qa", doha: "qa",
  singapore: "sg", singapur: "sg",
  france: "fr", fransa: "fr", paris: "fr",
  russia: "ru", rusya: "ru", moscow: "ru", moskova: "ru",
  malaysia: "my", malezya: "my", "kuala lumpur": "my",
  tunisia: "tn", tunus: "tn", tunis: "tn",
  algeria: "dz", cezayir: "dz", algiers: "dz",
  indonesia: "id", endonezya: "id", jakarta: "id", cakarta: "id",
  morocco: "ma", fas: "ma", rabat: "ma",
  portugal: "pt", portekiz: "pt", lisbon: "pt", lizbon: "pt",
  jordan: "jo", ürdün: "jo", amman: "jo",
};

/** Konum adı metninden yöntem tahmini (ülke kodu yoksa yedek). */
export function suggestMethodForLocation(
  locationName?: string | null,
): number | null {
  if (!locationName) return null;
  const parts = locationName
    .split(",")
    // "İ" küçültülünce kalan birleşen nokta (U+0307) eşleşmeyi bozar.
    .map((part) => part.trim().toLowerCase().replace(/\u0307/g, ""))
    .filter(Boolean);
  // Ülke bilgisi sonda yer alır; sondan başa doğru ara.
  for (const part of parts.reverse()) {
    const method = methodForCountryCode(PLACE_COUNTRY[part]);
    if (method !== null) return method;
  }
  // "İstanbul, TR" gibi iki harfli ülke kodu yalnızca en sonda anlamlıdır.
  return parts.length > 1 && parts[0].length === 2
    ? methodForCountryCode(parts[0])
    : null;
}

/**
 * Otomatik mod için konumdan yöntem çöz: önce ülke kodu, sonra konum adı.
 * Hiçbiri tutmazsa null (çağıran mevcut yöntemi korur).
 */
export function autoMethodFor(opts: {
  countryCode?: string | null;
  locationName?: string | null;
}): number | null {
  return (
    methodForCountryCode(opts.countryCode) ??
    suggestMethodForLocation(opts.locationName)
  );
}
