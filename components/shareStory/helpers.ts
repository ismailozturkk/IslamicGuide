import type { FontPreset, TextBlockKey, TextBlockStyle } from "./types";

export const hexWithAlpha = (hex: string, opacity: number) => {
  const value = Math.max(0, Math.min(1, opacity));
  const alpha = Math.round(value * 255)
    .toString(16)
    .padStart(2, "0");
  return `${hex}${alpha}`;
};

export const normalizeHexColor = (value: string) => {
  const trimmed = value.trim();
  const withHash = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
  const shortMatch = /^#([0-9a-fA-F]{3})$/.exec(withHash);
  if (shortMatch) {
    return `#${shortMatch[1]
      .split("")
      .map((char) => char + char)
      .join("")
      .toUpperCase()}`;
  }
  if (/^#[0-9a-fA-F]{6}$/.test(withHash)) {
    return withHash.toUpperCase();
  }
  return null;
};

export const getFontStyle = (preset: FontPreset) => {
  switch (preset) {
    case "classic":
      return { fontFamily: "serif", fontWeight: "700" as const };
    case "soft":
      return { fontWeight: "400" as const };
    case "strong":
      return { fontWeight: "900" as const };
    case "typewriter":
      return { fontFamily: "monospace", fontWeight: "600" as const };
    case "elegant":
      return {
        fontFamily: "serif",
        fontStyle: "italic" as const,
        fontWeight: "500" as const,
      };
    default:
      return { fontWeight: "700" as const };
  }
};

export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

export const createQuoteStyle = (offset = 0): TextBlockStyle => ({
  x: clamp(0.1 + offset, 0.03, 0.7),
  y: clamp(0.58 + offset, 0.03, 0.82),
  boxWidth: 0.85,
  boxMinHeight: 0,
  padding: 12,
  borderRadius: 14,
  background: "#000000",
  backgroundOpacity: 0.32,
  backgroundBlur: 0,
  size: 27,
  color: "#FFFFFF",
  align: "center",
  font: "classic",
  bold: false,
  italic: false,
  underline: false,
});

export const createAyahStyle = (offset = 0): TextBlockStyle => ({
  x: clamp(0.08 + offset, 0.03, 0.7),
  y: clamp(0.23 + offset, 0.03, 0.82),
  boxWidth: 0.85,
  boxMinHeight: 0,
  padding: 10,
  borderRadius: 14,
  background: "#000000",
  backgroundOpacity: 0.28,
  backgroundBlur: 0,
  size: 18,
  color: "#FFFFFF",
  align: "center",
  font: "modern",
  bold: false,
  italic: false,
  underline: false,
  arabicSize: 22,
});

export const createBlockId = (type: TextBlockKey) =>
  `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
