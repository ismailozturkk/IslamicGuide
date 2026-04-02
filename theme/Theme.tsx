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
    cyan: string;   // Sureler, Dil Rozeti, Esma Sayıları
    emerald: string; // Namaz Vakitleri, İlerleme Çubuğu
    gold: string;   // Arapça Metinler, Seri, Altın Vurgular
    purple: string; // Abdest, Kıble, Pusula Vurguları
    red: string;    // Kur'an Rehberi, Hata/Çıkış Vurguları
    green: string;  // Hz. Muhammed'in Hayatı, Başarı
  };
  glass: string;        // Kartlar için yarı saydam arka plan
  accent: string;       // Ana vurgu rengi (Butonlar, ikonlar)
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

  // ── 2. GECEYARİSİ — Saf siyah OLED tema ─────────────────────────────────
  black: {
    ui: {
      level1: "#000000", // Saf Siyah (OLED)
      level2: "#0A0A0A", // Neutral 950
      level3: "#171717", // Neutral 900
      level4: "#262626", // Neutral 800
      level5: "#404040", // Neutral 700
    },
    text: {
      level1: "#FFFFFF",
      level2: "#FAFAFA", // Neutral 50
      level3: "#E5E5E5", // Neutral 200
      level4: "#A3A3A3", // Neutral 400
      level5: "#737373", // Neutral 500
    },
    brand: {
      cyan: "#22D3EE",
      emerald: "#34D399",
      gold: "#FBBF24",
      purple: "#A78BFA",
      red: "#F87171",
      green: "#4ADE80",
    },
    glass: "rgba(255, 255, 255, 0.05)",
    accent: "#EAB308",       // Altın Sarısı (Yellow 500)
    secondaryAccent: "#CA8A04", // Dark Gold
    error: "#DC2626",
    success: "#16A34A",
    warning: "#EA580C",
  },

  // ── 3. ZÜMRÜT — İslami yeşil tema ────────────────────────────────────────
  green: {
    ui: {
      level1: "#022C22", // Emerald 950
      level2: "#064E3B", // Emerald 900
      level3: "#065F46", // Emerald 800
      level4: "#047857", // Emerald 700
      level5: "#059669", // Emerald 600
    },
    text: {
      level1: "#F0FDF4", // Emerald 50
      level2: "#DCFCE7", // Emerald 100
      level3: "#BBF7D0", // Emerald 200
      level4: "#86EFAC", // Emerald 300
      level5: "#4ADE80", // Emerald 400
    },
    brand: {
      cyan: "#67E8F9",
      emerald: "#A7F3D0",
      gold: "#FDE68A",
      purple: "#DDD6FE",
      red: "#FECACA",
      green: "#BBF7D0",
    },
    glass: "rgba(255, 255, 255, 0.1)",
    accent: "#F59E0B",       // Kehribar (Amber 500)
    secondaryAccent: "#D97706", // Dark Amber
    error: "#991B1B",
    success: "#059669",
    warning: "#B45309",
  },

  // ── 4. ALTIN — Çöl Altını / Geleneksel İslami tema ───────────────────────
  gold: {
    ui: {
      level1: "#1A1200", // Çok koyu kehribar
      level2: "#271C00", // Koyu amber
      level3: "#3B2A00", // Orta amber koyu
      level4: "#5C4100", // Amber 900
      level5: "#78580A", // Amber 800
    },
    text: {
      level1: "#FFFBEB", // Amber 50
      level2: "#FEF3C7", // Amber 100
      level3: "#FDE68A", // Amber 200
      level4: "#FCD34D", // Amber 300
      level5: "#FBBF24", // Amber 400
    },
    brand: {
      cyan: "#7DD3FC",   // Sky 300
      emerald: "#6EE7B7", // Emerald 300
      gold: "#F59E0B",   // Amber 500
      purple: "#C4B5FD", // Violet 300
      red: "#FCA5A5",    // Red 300
      green: "#86EFAC",  // Green 300
    },
    glass: "rgba(245, 158, 11, 0.12)",
    accent: "#F59E0B",       // Amber 500
    secondaryAccent: "#D97706", // Amber 600
    error: "#991B1B",
    success: "#065F46",
    warning: "#92400E",
  },

  // ── 5. MİSTİK MOR — Derin mor / gece teması ──────────────────────────────
  purple: {
    ui: {
      level1: "#0D0720", // Çok koyu mor
      level2: "#150D35", // Violet 950
      level3: "#1E1250", // Violet 900
      level4: "#2D1B69", // Violet 800
      level5: "#3D2595", // Violet 700
    },
    text: {
      level1: "#FAF5FF", // Violet 50
      level2: "#F3E8FF", // Violet 100
      level3: "#E9D5FF", // Violet 200
      level4: "#D8B4FE", // Violet 300
      level5: "#C084FC", // Violet 400
    },
    brand: {
      cyan: "#67E8F9",   // Cyan 300
      emerald: "#6EE7B7", // Emerald 300
      gold: "#FDE68A",   // Amber 200
      purple: "#A78BFA", // Violet 400
      red: "#FCA5A5",    // Red 300
      green: "#86EFAC",  // Green 300
    },
    glass: "rgba(167, 139, 250, 0.12)",
    accent: "#A78BFA",       // Violet 400
    secondaryAccent: "#7C3AED", // Violet 600
    error: "#B91C1C",
    success: "#059669",
    warning: "#B45309",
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
