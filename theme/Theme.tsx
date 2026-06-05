export type ThemeType =
  | "blue"
  | "black"
  | "green"
  | "gold"
  | "purple"
  | "kaaba"
  | "mushaf"
  | "white"
  | "maroon"
  | "turquoise"
  | "medinaNight";
export interface ThemePalette {
  ui: {
    level1: string; // Ana Arka Plan (En koyu)
    level2: string; // Kartlar ve Yüzeyler
    level3: string; // Giriş alanları ve İkincil yüzeyler
    level4: string; // Kenarlıklar ve Ayırıcılar
    level5: string; // Pasif öğeler veya Hafif vurgular
  };
  text: {
    level1: string; // Başlıklar (Saf beyaz/Parlak)
    level2: string; // Ana metin içeriği
    level3: string; // Yardımcı metinler / Gri tonları
    level4: string; // Devre dışı veya İkincil metinler
    level5: string; // Çok silik metinler / İpucu metni
  };
  brand: {
    cyan: string; // Sure/Cüz sayıları, hadis kategori rozeti, Esma sayıları
    emerald: string; // Namaz vakitleri, ilerleme çubuğu
    gold: string; // Arapça metinler, hadis numaraları, Splash/Quran vurguları
    goldLight: string; // Açık altın ton (ince ayrımlar için)
    purple: string; // Kuran Cüz ilerleme, hadis rivayet rozeti
    red: string; // ElifBa kalın harf sınıfı, hata/çıkış vurguları
    green: string; // Kuran Mushaf/sayfa istatistikleri, başarı
  };
  glass: string; // Kartlar için yarı saydam arka plan
  accent: string; // Ana vurgu rengi (butonlar, ikonlar, aktif tab)
  secondaryAccent: string; // İkincil vurgu rengi (basılı durum, derin gradient)
  error: string;
  success: string;
  warning: string;
  statusBar: "light" | "dark";
  shadow: string; // Tema ile uyumlu derin kart gölgesi
  glow: string; // Canlı vurgu ışığı — accent rengine eşleştirilmiş
  borderHighlight: string; // Aktif/seçili alan kenarlık rengi
}

export const Themes: Record<ThemeType, ThemePalette> = {
  // ── 1. MAVİ — Varsayılan koyu lacivert tema ──────────────────────────────
  blue: {
    ui: {
      level1: "#0F172A", // Slate 900
      level2: "#1E293B", // Slate 800
      level3: "#2C3D57", // Deep Blue
      level4: "#334155", // Slate 700
      level5: "#475569", // Slate 600
    },
    text: {
      level1: "#FFFFFF",
      level2: "#F1F5F9", // Slate 100
      level3: "#CBD5E1", // Slate 300
      level4: "#94A3B8", // Slate 400
      level5: "#64748B", // Slate 500
    },
    brand: {
      cyan: "#00F7FF",
      emerald: "#41FFC0",
      gold: "#FFC232",
      goldLight: "#E8D5A0",
      purple: "#ACA2FF",
      red: "#FF5E5E",
      green: "#68FF54",
    },
    glass: "rgba(255, 255, 255, 0.08)",
    accent: "#84B5FF",
    secondaryAccent: "#4992FF",
    error: "#EF4444",
    success: "#10B981",
    warning: "#F59E0B",
    statusBar: "light",
    shadow: "rgba(15, 23, 42, 0.6)",
    glow: "rgba(132, 181, 255, 0.15)", // FIX: accent #84B5FF ile hizalandı (önceki: cyan tabanlı rgba(0,247,255,0.15))
    borderHighlight: "#4992FF",
  },

  // ── 2. GECEYARİSİ — Yumuşatılmış Siyah / Koyu Gri Tema ─────────────────
  black: {
    ui: {
      level1: "#09090B", // Zinc 950
      level2: "#18181B", // Zinc 900
      level3: "#27272A", // Zinc 800
      level4: "#3F3F46", // Zinc 700
      level5: "#52525B", // Zinc 600
    },
    text: {
      level1: "#F4F4F5", // Zinc 50
      level2: "#E4E4E7", // Zinc 200
      level3: "#A1A1AA", // Zinc 400
      level4: "#71717A", // Zinc 500
      level5: "#616169", // FIX: önceki "#52525B" ui.level5 ile aynıydı — 1 ton açıldı
    },
    brand: {
      cyan: "#38BDF8", // Sky 400
      emerald: "#34D399", // Emerald 400
      gold: "#FBBF24", // Amber 400
      goldLight: "#E8D5A0",
      purple: "#A78BFA", // Violet 400
      red: "#F87171", // Red 400
      green: "#4ADE80", // Green 400
    },
    glass: "rgba(255, 255, 255, 0.04)",
    accent: "#EAB308", // Yellow 500
    secondaryAccent: "#CA8A04", // Yellow 600
    error: "#EF4444",
    success: "#10B981",
    warning: "#F59E0B",
    statusBar: "light",
    shadow: "rgba(0, 0, 0, 0.8)",
    glow: "rgba(234, 179, 8, 0.15)",
    borderHighlight: "#EAB308",
  },

  // ── 3. ZÜMRÜT — Göz Yormayan Pastel Yeşil Tema ─────────────────────────
  green: {
    ui: {
      level1: "#0B1210",
      level2: "#141F1A",
      level3: "#1C2B25",
      level4: "#283D33",
      level5: "#365244",
    },
    text: {
      level1: "#F1F8F5",
      level2: "#E0ECE6",
      level3: "#C4DED1",
      level4: "#A2CCB6",
      level5: "#7FAD96",
    },
    brand: {
      cyan: "#5EEAD4", // Teal 300
      emerald: "#6EE7B7", // Emerald 300 — namaz/ilerleme
      gold: "#FDE68A",
      goldLight: "#E8D5A0",
      purple: "#C4B5FD",
      red: "#FCA5A5",
      green: "#4ADE80", // FIX: önceki "#6EE7B7" brand.emerald ile aynıydı — Green-400 ile ayrıştırıldı
    },
    glass: "rgba(162, 204, 182, 0.06)",
    accent: "#DEB872",
    secondaryAccent: "#B89656",
    error: "#F87171",
    success: "#34D399",
    warning: "#FBBF24",
    statusBar: "light",
    shadow: "rgba(11, 18, 16, 0.7)",
    glow: "rgba(222, 184, 114, 0.15)",
    borderHighlight: "#DEB872",
  },

  // ── 4. ALTIN — Yumuşatılmış Sıcak Kum / Çöl Gecesi Teması ──────────────
  gold: {
    ui: {
      level1: "#151310",
      level2: "#201D18",
      level3: "#2F2A22",
      level4: "#413A30",
      level5: "#554D40",
    },
    text: {
      level1: "#F9F6F0",
      level2: "#E8E2D6",
      level3: "#CFBC9D",
      level4: "#B19973",
      level5: "#8E7855",
    },
    brand: {
      cyan: "#7DD3FC",
      emerald: "#6EE7B7",
      gold: "#FCD34D",
      goldLight: "#E8D5A0",
      purple: "#C4B5FD",
      red: "#FCA5A5",
      green: "#86EFAC",
    },
    glass: "rgba(207, 188, 157, 0.05)",
    accent: "#CEAC75",
    secondaryAccent: "#A6885A",
    error: "#F87171",
    success: "#34D399",
    warning: "#FBBF24",
    statusBar: "light",
    shadow: "rgba(21, 19, 16, 0.7)",
    glow: "rgba(206, 172, 117, 0.15)",
    borderHighlight: "#CEAC75",
  },

  // ── 5. MİSTİK MOR — Kadife ve Derin Gece Teması ────────────────────────
  purple: {
    ui: {
      level1: "#0F0E17",
      level2: "#1A1825",
      level3: "#272338",
      level4: "#383151",
      level5: "#4B426A",
    },
    text: {
      level1: "#F6F5FA",
      level2: "#E9E6F2",
      level3: "#D1CAE6",
      level4: "#B2A7D4",
      level5: "#9284BB",
    },
    brand: {
      cyan: "#A5F3FC",
      emerald: "#A7F3D0",
      gold: "#FDE68A",
      goldLight: "#E8D5A0",
      purple: "#C4B5FD",
      red: "#FCA5A5", // FIX: önceki "#FECACA" (Rose-100) çok soluktu — Rose-300 ile güçlendirildi
      green: "#86EFAC", // FIX: önceki "#BBF7D0" (Mint-100) çok soluktu — Green-300 ile güçlendirildi
    },
    glass: "rgba(178, 167, 212, 0.06)",
    accent: "#A898D9",
    secondaryAccent: "#8475B0",
    error: "#F87171",
    success: "#34D399",
    warning: "#FBBF24",
    statusBar: "light",
    shadow: "rgba(15, 14, 23, 0.7)",
    glow: "rgba(168, 152, 217, 0.15)",
    borderHighlight: "#A898D9",
  },

  // ── 6. KÂBE — Siyah örtü + altın kiswah teması ─────────────────────────
  kaaba: {
    ui: {
      level1: "#000000",
      level2: "#0C0A05", // FIX: saf siyahtı (#080808) — alt yüzeyler hafif sıcaklaştırıldı, altın kenarlıklarla uyumlu
      level3: "#16120A", // FIX: nötr griydi (#111111) — input/yüzeylere altın tabanlı sıcaklık verildi (level4 geçişi yumuşatıldı)
      level4: "#2A2416",
      level5: "#3A321F",
    },
    text: {
      level1: "#FFFDF7",
      level2: "#F5EEDC",
      level3: "#D8C7A0",
      level4: "#A89462",
      level5: "#75643C",
    },
    brand: {
      cyan: "#67E8F9",
      emerald: "#34D399",
      gold: "#FACC15",
      goldLight: "#FDE68A",
      purple: "#C4B5FD",
      red: "#F87171",
      green: "#4ADE80",
    },
    glass: "rgba(250, 204, 21, 0.06)",
    accent: "#FACC15",
    secondaryAccent: "#B8860B",
    error: "#EF4444",
    success: "#10B981",
    warning: "#F59E0B",
    statusBar: "light",
    shadow: "rgba(0, 0, 0, 0.9)",
    glow: "rgba(250, 204, 21, 0.18)",
    borderHighlight: "#FACC15",
  },

  // ── 7. MUSHAF — Açık parşömen / Kuran sayfası teması ───────────────────
  mushaf: {
    ui: {
      level1: "#F5E9D0",
      level2: "#EFE0BF",
      level3: "#E4D0A8",
      level4: "#C9AD7A",
      level5: "#A8844D",
    },
    text: {
      level1: "#2A1B0F",
      level2: "#3B2818",
      level3: "#6B4A2D",
      level4: "#917A53", // FIX: hafif desatüre edildi — ikincil metin daha "soluk" okunuyor
      level5: "#AC9776", // FIX: ui.level5 (#A8844D) ile neredeyse aynıydı — griye kaydırılıp ayrıştırıldı (açık temada ipucu metni)
    },
    brand: {
      cyan: "#0E7490",
      emerald: "#047857",
      gold: "#B7791F",
      goldLight: "#D6B66A",
      purple: "#7C3AED",
      red: "#B91C1C",
      green: "#15803D",
    },
    glass: "rgba(90, 59, 28, 0.06)",
    accent: "#8B5E24",
    secondaryAccent: "#5C3B16",
    error: "#B91C1C",
    success: "#15803D",
    warning: "#B7791F",
    statusBar: "dark",
    shadow: "rgba(91, 59, 22, 0.25)",
    glow: "rgba(139, 94, 36, 0.14)",
    borderHighlight: "#8B5E24",
  },

  // ── 8. BEYAZ — Yumuşatılmış aydınlık tema (gri zemin + beyaz kartlar) ───
  white: {
    ui: {
      level1: "#EDF0F4", // FIX: saf #FFFFFF göz yoruyordu — yumuşak nötr gri zemine çekildi (ana arka plan)
      level2: "#FFFFFF", // Kartlar artık gri zemin üzerinde beyaz olarak beliriyor (gölge ile yükseliyor)
      level3: "#F5F7FA", // FIX: önceki #F1F5F9 zemine çok yakındı — beyaz kart içinde input alanı net ayrışıyor
      level4: "#DDE3EB", // FIX: kenarlık/ayırıcılar görünür hale getirildi (önceki #E2E8F0 fazla siliktı)
      level5: "#C3CBD6", // Pasif öğeler
    },
    text: {
      level1: "#0F172A",
      level2: "#1E293B",
      level3: "#475569",
      level4: "#64748B",
      level5: "#94A3B8",
    },
    brand: {
      cyan: "#0891B2",
      emerald: "#059669",
      gold: "#B7791F",
      goldLight: "#D6B66A",
      purple: "#7C3AED",
      red: "#DC2626",
      green: "#16A34A",
    },
    glass: "rgba(15, 23, 42, 0.04)",
    accent: "#0F766E",
    secondaryAccent: "#115E59",
    error: "#DC2626",
    success: "#16A34A",
    warning: "#D97706",
    statusBar: "dark",
    shadow: "rgba(15, 23, 42, 0.08)", // FIX: beyaz kartlar yumuşak gri zeminde daha doğal yükselsin diye 0.12'den indirildi
    glow: "rgba(15, 118, 110, 0.12)",
    borderHighlight: "#0F766E",
  },

  // ── 9. BORDO — Derin şarap kırmızısı teması ────────────────────────────
  maroon: {
    ui: {
      level1: "#14080B",
      level2: "#221014",
      level3: "#341820",
      level4: "#4A2430",
      level5: "#633240",
    },
    text: {
      level1: "#FFF7ED",
      level2: "#F7E7D0",
      level3: "#D8BFA0",
      level4: "#B88968",
      level5: "#8E674C",
    },
    brand: {
      cyan: "#67E8F9",
      emerald: "#6EE7B7",
      gold: "#F6C453",
      goldLight: "#F8D98B",
      purple: "#C4B5FD",
      red: "#FB7185",
      green: "#86EFAC",
    },
    glass: "rgba(216, 191, 160, 0.06)", // FIX: rastgele altındı (rgba(248,217,139)) — diğer renkli temalardaki gibi text tonuna (text.level3 sıcak tan) bağlandı
    accent: "#C2415D",
    secondaryAccent: "#8F263E",
    error: "#F87171",
    success: "#34D399",
    warning: "#FBBF24",
    statusBar: "light",
    shadow: "rgba(20, 8, 11, 0.75)",
    glow: "rgba(194, 65, 93, 0.16)",
    borderHighlight: "#C2415D",
  },

  // ── 10. TURKUAZ — Canlı deniz mavisi / teal teması ─────────────────────
  turquoise: {
    ui: {
      level1: "#071A22",
      level2: "#0D2730",
      level3: "#123642",
      level4: "#1D4B57",
      level5: "#2B6470",
    },
    text: {
      level1: "#F0FDFA",
      level2: "#CCFBF1",
      level3: "#A5D7D0", // FIX: parlak Teal-200'dü (#99F6E4) — yardımcı metin için desatüre edildi (hiyerarşi düzeltildi)
      level4: "#7AA8A2", // FIX: parlak Teal-300'dü (#5EEAD4) — alt metin satürasyonu ters artıyordu, mutelendirildi
      level5: "#557E78", // FIX: accent (#2DD4BF) ile bire bir AYNIYDI — silik ipucu metni için mute teal-gri yapıldı
    },
    brand: {
      cyan: "#22D3EE",
      emerald: "#34D399",
      gold: "#FACC15",
      goldLight: "#FDE68A",
      purple: "#A78BFA",
      red: "#E76F51",
      green: "#4ADE80",
    },
    glass: "rgba(45, 212, 191, 0.07)",
    accent: "#2DD4BF",
    secondaryAccent: "#0F766E",
    error: "#F87171",
    success: "#34D399",
    warning: "#FBBF24",
    statusBar: "light",
    shadow: "rgba(7, 26, 34, 0.75)",
    glow: "rgba(45, 212, 191, 0.16)",
    borderHighlight: "#2DD4BF",
  },

  // ── 11. MEDİNE GECESİ — Derin yeşil / Mescid-i Nebevi teması ───────────
  medinaNight: {
    ui: {
      level1: "#020807",
      level2: "#071310",
      level3: "#0E201A",
      level4: "#18362B",
      level5: "#244C3D",
    },
    text: {
      level1: "#F2FFF8",
      level2: "#DDF7E8",
      level3: "#B7DEC8",
      level4: "#8EB99F",
      level5: "#668A73",
    },
    brand: {
      cyan: "#5EEAD4",
      emerald: "#34D399",
      gold: "#D9B45F",
      goldLight: "#E8D5A0",
      purple: "#A78BFA",
      red: "#F87171",
      green: "#4ADE80",
    },
    glass: "rgba(52, 211, 153, 0.055)",
    accent: "#34D399",
    secondaryAccent: "#047857",
    error: "#EF4444",
    success: "#10B981",
    warning: "#F59E0B",
    statusBar: "light",
    shadow: "rgba(2, 8, 7, 0.85)",
    glow: "rgba(52, 211, 153, 0.14)",
    borderHighlight: "#34D399",
  },
};

/**
 * Kullanım:
 *   import { useTheme } from "@/hooks/useTheme";
 *   const theme = useTheme();
 *   <View style={{ backgroundColor: theme.ui.level1 }}>
 *     <Text style={{ color: theme.text.level1 }}>Başlık</Text>
 *   </View>
 */
