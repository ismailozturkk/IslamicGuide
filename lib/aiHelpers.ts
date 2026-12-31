// lib/aiHelpers.ts
// IslamicGuide — AI Cevap Yardımcı Fonksiyonları

import { AIResponse, AISource, AI_RESPONSE_TYPES } from "./aiTypes";
import quranInfo from "@/json/quran/core/QuranInfo.json";

// ─── KAYNAK TİPİ TESPİTİ ─────────────────────────────────────────
// Hadis kaynak/koleksiyon işaretleri. Bölüm adları (Hac, Talak, Nur, Nikah...)
// sure adlarıyla çakışabildiği için Kur'an ayrıştırmasından ÖNCE kontrol edilir.
const HADITH_PATTERN =
  /(buhari|buhârî|müslim|muslim|tirmizi|tirmizî|ebu davud|ebû dâvûd|nesai|nesâî|ibn mace|ibn mâce|muvatta|darimi|dârimî|müsned|musned|sünen|sunen|hadis|hadîs|rivayet|sahih|sahîh)/i;
const QURAN_PATTERN = /(sures[iî]|sûre|ayet[iî]?|âyet|kur'?an|kuran|surah|ayah)/i;

/**
 * Bir kaynak referansının türünü tespit eder. AI yapılandırılmış `type`
 * vermediğinde (eski string kayıtlar) veya tip eksikse kullanılır.
 */
export function detectSourceType(text: string): AISource["type"] {
  const raw = (text ?? "").toString();
  if (!raw.trim()) return "general";
  // Türkçe büyük-İ (İbn Mâce vb.) ASCII case-fold ile kaçtığı için tr-TR küçült.
  const t = raw.toLocaleLowerCase("tr-TR");
  // Önce hadis: bölüm adları sure adlarıyla çakışabildiği için öncelik hadiste.
  if (HADITH_PATTERN.test(t)) return "hadith";
  // Kur'an: anahtar kelime ya da geçerli bir sure/ayet referansı (parse hadisi
  // zaten eler, bu yüzden burada güvenle kullanılır).
  if (QURAN_PATTERN.test(t) || parseQuranReference(raw)) return "quran";
  return "general";
}

/**
 * Gemini çıktısından JSON bloğunu çıkarır.
 * Metin içindeki ```json ... ``` blokları veya doğrudan JSON'ı yakalar.
 */
export function extractJSON(text: string): object | null {
  if (!text || typeof text !== "string") return null;

  // 1) ```json ... ``` veya ``` ... ``` blokları
  const fenced = text.match(/```(?:json)?\s*\n?([\s\S]*?)```/);
  if (fenced) {
    try {
      return JSON.parse(fenced[1].trim());
    } catch {}
  }

  // 2) İlk { … } bloğunu bul
  const braceStart = text.indexOf("{");
  const braceEnd = text.lastIndexOf("}");
  if (braceStart !== -1 && braceEnd > braceStart) {
    try {
      return JSON.parse(text.substring(braceStart, braceEnd + 1));
    } catch {}
  }

  // 3) İlk [ … ] bloğunu bul (nadiren)
  const bracketStart = text.indexOf("[");
  const bracketEnd = text.lastIndexOf("]");
  if (bracketStart !== -1 && bracketEnd > bracketStart) {
    try {
      return JSON.parse(text.substring(bracketStart, bracketEnd + 1));
    } catch {}
  }

  return null;
}

/**
 * Null/undefined/tekil değeri güvenli diziye çevirir.
 */
export function safeArr<T>(val: T | T[] | null | undefined): T[] {
  if (val == null) return [];
  if (Array.isArray(val)) return val;
  return [val];
}

/**
 * Değeri güvenli string'e çevirir.
 * Gemini bazen nesne döndürür, bu fonksiyon onu stringe çevirir.
 */
export function safeStr(val: unknown): string {
  if (val == null) return "";
  if (typeof val === "string") return val;
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

/**
 * Güvenli sayı dönüşümü.
 */
export function safeNum(val: unknown, fallback: number = 0): number {
  if (val == null) return fallback;
  const n = Number(val);
  return isNaN(n) ? fallback : n;
}

/**
 * Ham Gemini çıktısını AIResponse objesine dönüştürür.
 * Başarısız olursa null döner (fallback: Markdown olarak gösterilir).
 */
export function parseAIResponse(rawText: string): AIResponse | null {
  if (!rawText) return null;

  const obj = extractJSON(rawText);
  if (!obj || typeof obj !== "object") return null;

  const candidate = obj as Record<string, unknown>;

  // `type` alanı kontrolü
  if (
    !candidate.type ||
    typeof candidate.type !== "string" ||
    !AI_RESPONSE_TYPES.includes(candidate.type as any)
  ) {
    return null;
  }

  // `title` alanı kontrolü (tüm tiplerde zorunlu)
  if (!candidate.title || typeof candidate.title !== "string") {
    return null;
  }

  // tips dizisi yoksa boş dizi ekle
  if (!Array.isArray(candidate.tips)) {
    candidate.tips = [];
  }

  // Geriye uyumluluk: sources string[] ise AISource[] yap
  if (candidate.type === "knowledge" && Array.isArray(candidate.sources)) {
    candidate.sources = candidate.sources.map((src: any) => {
      // Eski string kayıt → yapılandırılmış kaynağa çevir.
      if (typeof src === "string") {
        return { type: detectSourceType(src), reference: src };
      }
      // Nesne ama type eksik/geçersizse referans metninden tamamla.
      if (src && (typeof src.type !== "string" || !src.type)) {
        return { ...src, type: detectSourceType(String(src.reference ?? "")) };
      }
      return src;
    });
  }

  return candidate as unknown as AIResponse;
}

/**
 * HTTP hata kodlarını kullanıcı dostu mesaja çevirir.
 */
export function friendlyError(error: any): string {
  const msg = String(error?.message || error).toLowerCase();
  if (msg.includes("daily_limit")) {
    return "Bugünkü soru sınırına ulaştınız. Lütfen yarın tekrar deneyin.";
  }
  if (msg.includes("unauthorized")) {
    return "Oturumunuzun süresi dolmuş. Lütfen çıkış yapıp yeniden giriş yapın.";
  }
  if (msg.includes("message_too_long")) {
    return "Sorunuz çok uzun. Lütfen kısaltıp ya da daha az ayet/hadis ekleyip tekrar deneyin.";
  }
  if (msg.includes("429") || msg.includes("quota")) {
    return "Şu anda çok fazla istek var. Lütfen biraz bekleyip tekrar deneyin.";
  }
  if (msg.includes("503") || msg.includes("unavailable")) {
    return "Sunucu şu anda kullanılamıyor. Lütfen daha sonra tekrar deneyin.";
  }
  if (msg.includes("network") || msg.includes("fetch") || msg.includes("failed to send")) {
    return "İnternet bağlantınızı kontrol edip tekrar deneyin.";
  }
  return "Bir hata oluştu, lütfen tekrar deneyin.";
}

/**
 * AIResponse objesini okunabilir düz metne çevirir (kopyalama için).
 * JSON yerine insanın okuyabileceği formatta metin döner.
 */
export function aiResponseToText(data: AIResponse): string {
  const lines: string[] = [];

  lines.push(`📌 ${data.title}`);
  if (data.summary) lines.push(data.summary);
  lines.push("");

  switch (data.type) {
    case "prayer_guide": {
      if (data.steps?.length) {
        lines.push("── Adımlar ──");
        data.steps.forEach((s) => {
          lines.push(`${s.order}. ${s.title}`);
          lines.push(`   ${s.description}`);
        });
        lines.push("");
      }
      if (data.important_notes?.length) {
        lines.push("⚠️ Önemli Notlar:");
        data.important_notes.forEach((n) => lines.push(`• ${n}`));
        lines.push("");
      }
      break;
    }

    case "dua_collection": {
      if (data.duas?.length) {
        data.duas.forEach((d, i) => {
          lines.push(`── ${d.name} ──`);
          lines.push(d.arabic);
          if (d.transliteration) lines.push(`Okunuşu: ${d.transliteration}`);
          lines.push(`Anlamı: ${d.meaning}`);
          if (d.source) lines.push(`Kaynak: ${d.source}`);
          if (d.when_to_read) lines.push(`Ne zaman: ${d.when_to_read}`);
          if (i < data.duas.length - 1) lines.push("");
        });
        lines.push("");
      }
      break;
    }

    case "hajj_plan": {
      if (data.preparation?.length) {
        lines.push("── Hazırlık ──");
        data.preparation.forEach((p) => {
          const pr = p.priority === "high" ? "❗" : p.priority === "medium" ? "⚡" : "ℹ️";
          lines.push(`${pr} ${p.task}: ${p.detail}`);
        });
        lines.push("");
      }
      if (data.daily_program?.length) {
        lines.push("── Günlük Program ──");
        data.daily_program.forEach((day) => {
          lines.push(`Gün ${day.day}: ${day.title}`);
          day.activities?.forEach((a) => {
            const loc = a.location ? ` (${a.location})` : "";
            lines.push(`  ${a.time} — ${a.activity}${loc}`);
          });
        });
        lines.push("");
      }
      break;
    }

    case "islamic_comparison": {
      if (data.metrics?.length && data.items?.length) {
        lines.push("── Karşılaştırma ──");
        data.metrics.forEach((m) => {
          lines.push(`${m.label}:`);
          data.items.forEach((item) => {
            const val = m.values?.[item];
            lines.push(`  • ${item}: ${val != null ? String(val) : "—"}`);
          });
        });
        lines.push("");
      }
      if (data.conclusion) {
        lines.push(`✅ Sonuç: ${data.conclusion}`);
        lines.push("");
      }
      break;
    }

    case "checklist": {
      if (data.categories?.length) {
        data.categories.forEach((cat) => {
          lines.push(`── ${cat.name} ──`);
          cat.items?.forEach((item) => {
            const mark = item.is_essential ? "☐ [Zorunlu]" : "☐";
            lines.push(`${mark} ${item.text}`);
          });
          lines.push("");
        });
      }
      break;
    }

    case "knowledge": {
      if (data.content) {
        lines.push(data.content);
        lines.push("");
      }
      if (data.key_points?.length) {
        lines.push("── Anahtar Noktalar ──");
        data.key_points.forEach((p) => lines.push(`• ${p}`));
        lines.push("");
      }
      if (data.sources?.length) {
        lines.push("── Kaynaklar ──");
        data.sources.forEach((src) => {
          const s = typeof src === "string" ? { reference: src, quote: "" } : src;
          const quoteText = s.quote ? `\n   "${s.quote}"` : "";
          lines.push(`📖 ${s.reference}${quoteText}`);
        });
        lines.push("");
      }
      break;
    }
    default:
      lines.push("Bilinmeyen içerik tipi.");
  }

  if (data.tips?.length) {
    lines.push("💡 Tavsiyeler:");
    data.tips.forEach((t) => lines.push(`• ${t}`));
  }

  return lines.join("\n").trim();
}

// ─── KUR'AN REFERANSLARINI PARSE ETME (Deep Link için) ───────────
export function parseQuranReference(ref: string): { suraIndex: string; targetAyah: string } | null {
  if (!ref) return null;

  // Hadis kaynaklarını Kur'an gibi ayrıştırma — bölüm adları sure adlarıyla
  // çakışıp (ör. "Buhari, Hac 5" → Hac suresi) yanlış yönlendirmeye yol açıyordu.
  if (HADITH_PATTERN.test(ref.toLocaleLowerCase("tr-TR"))) return null;

  const normalizeStr = (str: string) =>
    str
      .toLocaleLowerCase("tr-TR")
      .replace(/[’‘'`´]/g, "")
      .replace(/[.\-–—_:;,\s]/g, "")
      .replace(/â/g, "a")
      .replace(/î/g, "i")
      .replace(/û/g, "u")
      .replace(/á/g, "a")
      .replace(/ı/g, "i")
      .replace(/ş/g, "s")
      .replace(/ğ/g, "g")
      .replace(/ü/g, "u")
      .replace(/ö/g, "o")
      .replace(/ç/g, "c")
      .replace(/suresi/g, "")
      .replace(/sure/g, "")
      .replace(/ayeti/g, "")
      .replace(/ayet/g, "")
      .replace(/surah/g, "");

  const normalizedRef = normalizeStr(ref);
  const plainRef = ref.toLocaleLowerCase("tr-TR");

  const specialRefs: Record<string, { suraIndex: string; targetAyah: string }> = {
    ayetelkursi: { suraIndex: "2", targetAyah: "255" },
    ayetulkursi: { suraIndex: "2", targetAyah: "255" },
    ayetelkursî: { suraIndex: "2", targetAyah: "255" },
    amenerresulu: { suraIndex: "2", targetAyah: "285" },
    amenerresulü: { suraIndex: "2", targetAyah: "285" },
    amenerrasulu: { suraIndex: "2", targetAyah: "285" },
    amenerrasulü: { suraIndex: "2", targetAyah: "285" },
  };

  for (const [key, value] of Object.entries(specialRefs)) {
    if (normalizedRef.includes(normalizeStr(key))) return value;
  }

  const resolveNumberedRef = (suraNo: string | undefined, ayahNo?: string) => {
    const suraIndex = Number(suraNo);
    const targetAyah = Number(ayahNo ?? 1);
    const sura = (quranInfo.sura as any[]).find((s) => Number(s.index) === suraIndex);
    if (
      sura &&
      Number.isFinite(targetAyah) &&
      targetAyah >= 1 &&
      targetAyah <= Number(sura.verseCount)
    ) {
      return { suraIndex: String(suraIndex), targetAyah: String(targetAyah) };
    }
    return null;
  };

  const numericRef = ref.match(/\b(\d{1,3})\s*[:/]\s*(\d{1,3})\b/);
  const numericMatch = resolveNumberedRef(numericRef?.[1], numericRef?.[2]);
  if (numericMatch) return numericMatch;

  const numberedSuraRef =
    plainRef.match(/\b(?:ayet|ayeti|ayah)\s*(\d{1,3})\b[^\d]*(?:sure|suresi|surah)\s*(\d{1,3})\b/) ??
    plainRef.match(/\b(\d{1,3})\s*\.?\s*(?:sure|suresi|surah)\b[^\d]*(\d{1,3})?\s*(?:\.?\s*(?:ayet|ayeti|ayah))?/) ??
    // "suresi" bilerek yok: "Kâfirûn Suresi 6"daki 6 sure değil ayet numarasıdır.
    plainRef.match(/\b(?:sure|surah)\s*(\d{1,3})\b[^\d]*(\d{1,3})?\s*(?:\.?\s*(?:ayet|ayeti|ayah))?/);

  if (numberedSuraRef) {
    const firstToken = numberedSuraRef[0].toLocaleLowerCase("tr-TR");
    const parsed =
      firstToken.startsWith("ayet") || firstToken.startsWith("ayah")
        ? resolveNumberedRef(numberedSuraRef[2], numberedSuraRef[1])
        : resolveNumberedRef(numberedSuraRef[1], numberedSuraRef[2]);
    if (parsed) return parsed;
  }

  // Sayıları bul (ayet numarası için)
  const numbers = ref.match(/\d+/g);
  const targetAyah = numbers ? numbers[numbers.length - 1] : "1";

  // Sure adı eşleşmesi: kelime bütünü aranır (yan yana iki kelime de denenir:
  // "Ta Ha", "Al-i İmran") ve en uzun ad kazanır. Alt dize araması "Kâfirûn"u
  // Kâf, "Sadaka"yı Sâd, "Nasr"ı Nâs sanabiliyordu.
  const words = ref.split(/[\s.,;:()[\]"“”\-–—_/]+/).map(normalizeStr).filter(Boolean);
  const candidates = new Set<string>(words);
  words.forEach((word, i) => {
    if (words[i + 1]) candidates.add(word + words[i + 1]);
    if (words[i + 2]) candidates.add(word + words[i + 1] + words[i + 2]);
  });
  // "el-Bakara" / "Bakara'nın" gibi ön ve son ekler
  const matches = (name: string) => {
    if (candidates.has(name)) return true;
    if (name.length < 5) return false;
    return words.some((word) => word.replace(/^(el|al|er|en|es|et|ez)/, "").startsWith(name) || word.startsWith(name));
  };

  let best: { sura: any; length: number } | null = null;
  for (const sura of quranInfo.sura as any[]) {
    const names = [sura.turkishName, sura.englishName]
      .map((name) => normalizeStr(name ?? ""))
      .filter(Boolean);
    for (const name of names) {
      if (matches(name) && name.length > (best?.length ?? 0)) {
        best = { sura, length: name.length };
      }
    }
  }
  if (!best) return null;

  const ayahNumber = Number(targetAyah);
  const validAyah = ayahNumber >= 1 && ayahNumber <= Number(best.sura.verseCount);
  return {
    suraIndex: String(best.sura.index),
    targetAyah: validAyah ? targetAyah : "1",
  };
}
