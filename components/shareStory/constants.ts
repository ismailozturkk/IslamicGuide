import type { FontPreset } from "./types";

export const SHARE_IMAGES = [
  { id: "000", source: require("@/assets/shareImage/000.jpg") },
  { id: "001", source: require("@/assets/shareImage/001.jpg") },
  { id: "002", source: require("@/assets/shareImage/002.jpg") },
  { id: "003", source: require("@/assets/shareImage/003.jpg") },
  { id: "004", source: require("@/assets/shareImage/004.jpg") },
  { id: "005", source: require("@/assets/shareImage/005.jpg") },
  { id: "006", source: require("@/assets/shareImage/006.jpg") },
  { id: "007", source: require("@/assets/shareImage/007.jpg") },
  { id: "008", source: require("@/assets/shareImage/008.jpg") },
  { id: "009", source: require("@/assets/shareImage/009.jpg") },
  { id: "010", source: require("@/assets/shareImage/010.jpg") },
  { id: "011", source: require("@/assets/shareImage/011.jpg") },
  { id: "012", source: require("@/assets/shareImage/012.jpg") },
  { id: "013", source: require("@/assets/shareImage/013.jpg") },
  { id: "014", source: require("@/assets/shareImage/014.jpg") },
  { id: "015", source: require("@/assets/shareImage/015.jpg") },
  { id: "016", source: require("@/assets/shareImage/016.jpg") },
  { id: "017", source: require("@/assets/shareImage/017.jpg") },
  { id: "018", source: require("@/assets/shareImage/018.jpg") },
  { id: "019", source: require("@/assets/shareImage/019.jpg") },
  { id: "020", source: require("@/assets/shareImage/020.jpg") },
  { id: "021", source: require("@/assets/shareImage/021.jpg") },
  { id: "022", source: require("@/assets/shareImage/022.jpg") },
  { id: "023", source: require("@/assets/shareImage/023.jpg") },
  { id: "024", source: require("@/assets/shareImage/024.jpg") },
  { id: "025", source: require("@/assets/shareImage/025.jpg") },
  { id: "026", source: require("@/assets/shareImage/026.jpg") },
  { id: "027", source: require("@/assets/shareImage/027.jpg") },
  { id: "028", source: require("@/assets/shareImage/028.jpg") },
  { id: "029", source: require("@/assets/shareImage/029.jpg") },
  { id: "030", source: require("@/assets/shareImage/030.jpg") },
  { id: "031", source: require("@/assets/shareImage/031.jpg") },
  { id: "032", source: require("@/assets/shareImage/032.jpg") },
  { id: "033", source: require("@/assets/shareImage/033.jpg") },
  { id: "034", source: require("@/assets/shareImage/034.jpg") },
  { id: "035", source: require("@/assets/shareImage/035.jpg") },
  { id: "036", source: require("@/assets/shareImage/036.jpg") },
  { id: "037", source: require("@/assets/shareImage/037.jpg") },
  { id: "038", source: require("@/assets/shareImage/038.jpg") },
];

export const IMAGE_CACHE_POLICY = "memory-disk" as const;
export const IMAGE_THUMB_WIDTH = 66;
export const DEFAULT_BACKGROUND_RADIUS = 18;
export const MAX_BACKGROUND_RADIUS = 64;
export const MAX_TEXT_RADIUS = 64;
export const MAX_BACKGROUND_PADDING = 32;

export const RATIOS = [
  { id: "story", label: "9:16", ratio: 9 / 16 },
  { id: "square", label: "1:1", ratio: 1 },
];

export const TEXT_COLORS = [
  "#FFFFFF",
  "#000000",
  "#111827",
  "#FDE68A",
  "#DCFCE7",
  "#E0E7FF",
  "#FCA5A5",
  "#FCD34D",
  "#86EFAC",
  "#93C5FD",
  "#C4B5FD",
  "#F9A8D4",
  "#EF4444",
  "#F59E0B",
  "#10B981",
  "#3B82F6",
  "#8B5CF6",
  "#EC4899",
];

export const BACKGROUND_COLORS = [
  "#000000",
  "#FFFFFF",
  "#14532D",
  "#312E81",
  "#7F1D1D",
  "#1E3A8A",
  "#065F46",
  "#831843",
  "#451A03",
  "#3F6212",
  "#1E40AF",
  "#047857",
  "#9D174D",
  "#78350F",
  "#4D7C0F",
  "#0F172A",
  "#334155",
  "#475569",
  "#64748B",
  "#94A3B8",
];

export const FONT_PRESETS: { id: FontPreset; label: string }[] = [
  { id: "modern", label: "Modern" },
  { id: "classic", label: "Klasik" },
  { id: "soft", label: "Yumuşak" },
  { id: "strong", label: "Vurgu" },
  { id: "typewriter", label: "Daktilo" },
  { id: "elegant", label: "Zarif" },
];
