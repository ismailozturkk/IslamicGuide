export const hexToRgb = (hex: string): [number, number, number] | null => {
  const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return r ? [parseInt(r[1], 16), parseInt(r[2], 16), parseInt(r[3], 16)] : null;
};

export const rgbToHsl = (r: number, g: number, b: number): [number, number, number] => {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0; const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return [h * 360, s * 100, l * 100];
};

export const hslToRgb = (h: number, s: number, l: number): [number, number, number] => {
  h /= 360; s /= 100; l /= 100;
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t: number) => {
    if (t < 0) t += 1; if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
};

export const rgbToHex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("").toUpperCase();

export const shiftLightness = (hex: string, deltaL: number): string => {
  const rgb = hexToRgb(hex); if (!rgb) return hex;
  const [h, s, l] = rgbToHsl(...rgb);
  return rgbToHex(...hslToRgb(h, s, Math.max(2, Math.min(97, l + deltaL))));
};

export const generateLevels5 = (base: string, step: number): [string, string, string, string, string] =>
  [0, 1, 2, 3, 4].map((i) => shiftLightness(base, i * step)) as [string, string, string, string, string];

export const normalizeHex = (input?: string | null): string | null => {
  if (typeof input !== "string") return null;
  let h = input.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(h)) {
    h = h.split("").map((c) => c + c).join("");
  }
  if (/^[0-9a-fA-F]{6}$/.test(h)) return "#" + h.toUpperCase();
  return null;
};

export const toHex = (color?: string | null): string => {
  if (typeof color !== "string") return "#000000";
  const hex = normalizeHex(color);
  if (hex) return hex;
  const match = color.match(/rgba?\(([^)]+)\)/i);
  if (match) {
    const [r, g, b] = match[1].split(",").map((s) => parseFloat(s.trim()));
    return rgbToHex(
      Math.max(0, Math.min(255, Math.round(r || 0))),
      Math.max(0, Math.min(255, Math.round(g || 0))),
      Math.max(0, Math.min(255, Math.round(b || 0))),
    );
  }
  return "#000000";
};

export const luminance = (color?: string | null): number => {
  const rgb = hexToRgb(toHex(color)) || [0, 0, 0];
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const isLightSurface = (color?: string | null): boolean =>
  luminance(toHex(color)) > 0.179;

export const alpha = (color: string, opacity: number): string => {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(opacity) ? opacity : 1));
  const rgb = hexToRgb(toHex(color)) || [0, 0, 0];
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${clamped})`;
};

export const ACCENT_PRESETS = [
  "#84B5FF", "#4992FF", "#60A5FA", "#38BDF8",
  "#FACC15", "#FCD34D", "#DEB872", "#CEAC75",
  "#34D399", "#4ADE80", "#6EE7B7",
  "#A898D9", "#C084FC",
  "#C2415D", "#FB7185",
  "#2DD4BF",
];

export const UI_PRESETS = [
  "#0F172A", "#09090B", "#0F0E17", "#0B1210", "#151310",
  "#071A22", "#14080B", "#020807", "#000000", "#1A0A14",
  "#EDF0F4", "#F5E9D0",
];

export const TEXT_DARK_PRESETS = [
  "#FFFFFF", "#F4F4F5", "#F1F8F5", "#F9F6F0", "#F6F5FA",
  "#FFFDF7", "#F0FDFA", "#FFF7ED",
];

export const TEXT_LIGHT_PRESETS = [
  "#0F172A", "#09090B", "#2A1B0F", "#1E293B",
];

export const CREATOR_ICONS = [
  "palette", "star", "heart", "weather-night",
  "moon-waning-crescent", "leaf", "star-four-points", "creation",
  "cube-outline", "book-open-page-variant", "white-balance-sunny", "cards-heart",
  "waves", "mosque", "crown", "fire",
  "compass-rose", "earth", "shield-star", "feather",
  "lightning-bolt", "snowflake", "water", "flower",
];
