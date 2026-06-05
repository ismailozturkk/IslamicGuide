// lib/aiTypes.ts
// IslamicGuide — AI Yapılandırılmış Cevap Tipleri
// Navia mimarisi referans alınarak oluşturulmuştur.

// ─── KAYNAK YAPISI (Kur'an, Hadis vb.) ──────────────────────────────────────
export interface AISource {
  type: "quran" | "hadith" | "scholar" | "general";
  reference: string; // Örn: "Bakara Suresi, 255", "Buhari, İman 1"
  quote?: string; // Kaynağın alıntısı (opsiyonel)
}

// ─── 1. NAMAZ REHBERİ ───────────────────────────────────────────────────────
export interface AIPrayerGuide {
  type: "prayer_guide";
  title: string;
  summary: string;
  steps: Array<{
    order: number;
    title: string;
    description: string;
    icon?: string;
  }>;
  important_notes?: string[];
  tips: string[];
}

// ─── 2. DUA KOLEKSİYONU ─────────────────────────────────────────────────────
export interface AIDuaCollection {
  type: "dua_collection";
  title: string;
  summary: string;
  duas: Array<{
    name: string;
    arabic: string;
    transliteration: string;
    meaning: string;
    source?: string | AISource;
    when_to_read?: string;
  }>;
  tips: string[];
}

// ─── 3. HAC / UMRE PLANI ─────────────────────────────────────────────────────
export interface AIHajjPlan {
  type: "hajj_plan";
  title: string;
  summary: string;
  preparation: Array<{
    task: string;
    detail: string;
    priority: "high" | "medium" | "low";
  }>;
  daily_program: Array<{
    day: number;
    title: string;
    activities: Array<{
      time: string;
      activity: string;
      location?: string;
    }>;
  }>;
  tips: string[];
}

// ─── 4. İSLAMİ KARŞILAŞTIRMA ────────────────────────────────────────────────
export interface AIIslamicComparison {
  type: "islamic_comparison";
  title: string;
  summary: string;
  items: string[]; // Karşılaştırılan öğeler (ör: ["Hanefi", "Şafii"])
  metrics: Array<{
    label: string;
    values: Record<string, string | number>;
  }>;
  conclusion: string;
  tips: string[];
}

// ─── 5. KONTROL LİSTESİ ─────────────────────────────────────────────────────
export interface AIChecklist {
  type: "checklist";
  title: string;
  summary: string;
  categories: Array<{
    name: string;
    items: Array<{
      text: string;
      is_essential: boolean;
    }>;
  }>;
  tips: string[];
}

// ─── 6. GENEL BİLGİ ─────────────────────────────────────────────────────────
export interface AIKnowledge {
  type: "knowledge";
  title: string;
  summary: string;
  content: string; // Ana metin (Markdown destekli)
  key_points?: string[];
  sources?: AISource[];
  tips: string[];
}

// ─── BİRLEŞİK TİP ──────────────────────────────────────────────────────────
export type AIResponse =
  | AIPrayerGuide
  | AIDuaCollection
  | AIHajjPlan
  | AIIslamicComparison
  | AIChecklist
  | AIKnowledge;

// ─── TİP GUARD'LARI ─────────────────────────────────────────────────────────
export const isPrayerGuide = (r: AIResponse): r is AIPrayerGuide =>
  r.type === "prayer_guide";
export const isDuaCollection = (r: AIResponse): r is AIDuaCollection =>
  r.type === "dua_collection";
export const isHajjPlan = (r: AIResponse): r is AIHajjPlan =>
  r.type === "hajj_plan";
export const isIslamicComparison = (r: AIResponse): r is AIIslamicComparison =>
  r.type === "islamic_comparison";
export const isChecklist = (r: AIResponse): r is AIChecklist =>
  r.type === "checklist";
export const isKnowledge = (r: AIResponse): r is AIKnowledge =>
  r.type === "knowledge";

// ─── GEÇERLİ TİP ANAHTARLARI ────────────────────────────────────────────────
export const AI_RESPONSE_TYPES = [
  "prayer_guide",
  "dua_collection",
  "hajj_plan",
  "islamic_comparison",
  "checklist",
  "knowledge",
] as const;

export type AIResponseType = (typeof AI_RESPONSE_TYPES)[number];
