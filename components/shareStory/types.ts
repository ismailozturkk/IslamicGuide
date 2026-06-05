export type TextBlockKey = "quote" | "ayah" | "hadith";

export type FontPreset =
  | "modern"
  | "classic"
  | "soft"
  | "strong"
  | "typewriter"
  | "elegant";

export type TextAlign = "left" | "center" | "right";
export type AyahMode = "both" | "meal" | "arabic";
export type BorderSyncMode = "off" | "background" | "text";

export type TextBlockStyle = {
  x: number;
  y: number;
  boxWidth: number;
  boxMinHeight: number;

  background: string;
  backgroundOpacity: number;
  backgroundBlur: number;
  padding: number;
  borderRadius: number;

  size: number;
  color: string;
  align: TextAlign;
  font: FontPreset;
  bold: boolean;
  italic: boolean;
  underline: boolean;

  arabicSize?: number;
  arabicColor?: string;
  arabicBold?: boolean;
  arabicItalic?: boolean;
  arabicUnderline?: boolean;

  mealSize?: number;
  mealColor?: string;
  mealBold?: boolean;
  mealItalic?: boolean;
  mealUnderline?: boolean;

  refSize?: number;
  refColor?: string;
  refAlign?: TextAlign;
  refBold?: boolean;
  refItalic?: boolean;
  refUnderline?: boolean;
};

export type SelectedAyah = {
  suraIndex: number;
  ayahIndex: number;
  suraName: string;
  arabic: string;
  meal: string;
};

export type SelectedHadith = {
  id: number;
  category: string;
  rumor: string;
  source: string;
  text: string;
  explanation?: string;
};

export type StoryBlock = {
  id: string;
  type: TextBlockKey;
  text: string;
  ayahs: SelectedAyah[];
  hadith?: SelectedHadith | null;
  ayahMode: AyahMode;
  style: TextBlockStyle;
};
