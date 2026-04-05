export type ThemeType = "blue" | "black" | "green" | "gold" | "purple";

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
    cyan: string; // Sureler, Dil Rozeti, Esma Sayıları
    emerald: string; // Namaz Vakitleri, İlerleme Çubuğu
    gold: string; // Arapça Metinler, Seri, Altın Vurgular
    goldLight: string; // Arapça Metinler, Seri, Altın Vurgular
    purple: string; // Abdest, Kıble, Pusula Vurguları
    red: string; // Kur'an Rehberi, Hata/Çıkış Vurguları
    green: string; // Hz. Muhammed'in Hayatı, Başarı
  };
  glass: string; // Kartlar için yarı saydam arka plan
  accent: string; // Ana vurgu rengi (Butonlar, ikonlar)
  secondaryAccent: string; // İkincil vurgu rengi
  error: string;
  success: string;
  warning: string;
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
      cyan: "#00f7ffff",
      emerald: "#41ffc0c5",
      gold: "#ffc232",
      goldLight: "#E8D5A0",
      purple: "#aca2ffff",
      red: "#ff5e5eff",
      green: "#68ff54ff",
    },
    glass: "rgba(255, 255, 255, 0.08)",
    accent: "#84B5FF",
    secondaryAccent: "#4992FF",
    error: "#EF4444",
    success: "#10B981",
    warning: "#F59E0B",
  },

  // ── 2. GECEYARİSİ — Yumuşatılmış Siyah / Koyu Gri Tema ─────────────────
  black: {
    ui: {
      level1: "#09090B", // Çok Koyu Gri (Zinc 950 - Göz yormayan siyah)
      level2: "#18181B", // Zinc 900 (Kartlar için yumuşak zemin)
      level3: "#27272A", // Zinc 800
      level4: "#3F3F46", // Zinc 700
      level5: "#52525B", // Zinc 600
    },
    text: {
      level1: "#F4F4F5", // Kırık beyaz (Zinc 50)
      level2: "#E4E4E7", // Zinc 200
      level3: "#A1A1AA", // Zinc 400 (Yumuşak gri)
      level4: "#71717A", // Zinc 500
      level5: "#52525B", // Zinc 600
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
    accent: "#EAB308", // Soft Sarı (Yellow 500)
    secondaryAccent: "#CA8A04", // Yellow 600
    error: "#EF4444",
    success: "#10B981",
    warning: "#F59E0B",
  },

  // ── 3. ZÜMRÜT — Göz Yormayan Pastel Yeşil Tema ─────────────────────────
  green: {
    ui: {
      level1: "#0B1210", // Çok derin ve silik çam yeşili (Slate green)
      level2: "#141F1A", // Kartlar (Çok düşük kontrast)
      level3: "#1C2B25", // Alt Yüzeyler
      level4: "#283D33", // Kenarlıklar
      level5: "#365244", // Pasif Öğeler
    },
    text: {
      level1: "#F1F8F5", // Nane beyazı
      level2: "#E0ECE6", // Ana metin
      level3: "#C4DED1", // Yardımcı metin
      level4: "#A2CCB6", // İkincil
      level5: "#7FAD96", // İpucu
    },
    brand: {
      cyan: "#5EEAD4", // Teal 300
      emerald: "#6EE7B7",
      gold: "#FDE68A",
      goldLight: "#E8D5A0",
      purple: "#C4B5FD",
      red: "#FCA5A5",
      green: "#6EE7B7",
    },
    glass: "rgba(162, 204, 182, 0.06)",
    accent: "#DEB872", // Çok soft kumsal altını
    secondaryAccent: "#B89656",
    error: "#F87171",
    success: "#34D399",
    warning: "#FBBF24",
  },

  // ── 4. ALTIN — Yumuşatılmış Sıcak Kum / Çöl Gecesi Teması ──────────────
  gold: {
    ui: {
      level1: "#151310", // Çok koyu taupe / kahve-gri
      level2: "#201D18", // Yumuşatılmış kartlar
      level3: "#2F2A22", // Giriş alanları
      level4: "#413A30", // Kenarlıklar
      level5: "#554D40", // Pasif öğeler
    },
    text: {
      level1: "#F9F6F0", // Sıcak mat beyaz
      level2: "#E8E2D6", // Ana metin (Kirli krem)
      level3: "#CFBC9D", // Yardımcı metin
      level4: "#B19973", // İkincil metin
      level5: "#8E7855", // İpucu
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
    accent: "#CEAC75", // Çok pastel, soft altın rengi
    secondaryAccent: "#A6885A",
    error: "#F87171",
    success: "#34D399",
    warning: "#FBBF24",
  },

  // ── 5. MİSTİK MOR — Kadife ve Derin Gece Teması ────────────────────────
  purple: {
    ui: {
      level1: "#0F0E17", // Çok silik koyu mor-gri
      level2: "#1A1825", // Kartlar (Kadife moru)
      level3: "#272338", // Yüzeyler
      level4: "#383151", // Kenarlıklar
      level5: "#4B426A", // Pasif öğeler
    },
    text: {
      level1: "#F6F5FA", // Hafif lila beyazı
      level2: "#E9E6F2", // Ana metin
      level3: "#D1CAE6", // Yardımcı metin
      level4: "#B2A7D4", // İkincil metin
      level5: "#9284BB", // Silik
    },
    brand: {
      cyan: "#A5F3FC",
      emerald: "#A7F3D0",
      gold: "#FDE68A",
      goldLight: "#E8D5A0",
      purple: "#C4B5FD",
      red: "#FECACA",
      green: "#BBF7D0",
    },
    glass: "rgba(178, 167, 212, 0.06)",
    accent: "#A898D9", // Soft lavanta / pastel mor
    secondaryAccent: "#8475B0",
    error: "#F87171",
    success: "#34D399",
    warning: "#FBBF24",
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
