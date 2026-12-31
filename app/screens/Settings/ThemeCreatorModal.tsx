import { trUpper } from "@/utils/turkishText";
import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import { ThemePalette, Themes } from "@/theme/Theme";
import { type CustomThemeEntry } from "@/context/CustomThemesContext";
import {
  ACCENT_PRESETS, CREATOR_ICONS, TEXT_DARK_PRESETS, TEXT_LIGHT_PRESETS, UI_PRESETS,
  generateLevels5, shiftLightness,
} from "@/utils/colorUtils";
import React, { useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView, Modal, Platform, ScrollView, StatusBar,
  Text, TextInput, TouchableOpacity, View,
} from "react-native";

// ─── ThemePreview ─────────────────────────────────────────────────────────────

interface ThemePreviewProps {
  p: ThemePalette;
  name: string;
  icon: string;
  uiLevels: string[];
  textLevels: string[];
}

export const ThemePreview: React.FC<ThemePreviewProps> = ({ p, name, icon, uiLevels, textLevels }) => (
  <View style={{ borderRadius: 14, overflow: "hidden", borderWidth: 1.5, borderColor: p.accent + "55" }}>
    <View style={{ backgroundColor: p.ui.level1, flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 10, gap: 10 }}>
      <View style={{ width: 26, height: 26, borderRadius: 8, backgroundColor: p.accent + "22", alignItems: "center", justifyContent: "center" }}>
        <IconSymbol family="MaterialCommunityIcons" name={icon} size={13} color={p.accent} />
      </View>
      <Text allowFontScaling={false} style={{ color: p.text.level1, fontSize: 12, fontWeight: "800", flex: 1 }} numberOfLines={1}>
        {name || "Tema Adı"}
      </Text>
      <View style={{ flexDirection: "row", gap: 4 }}>
        {[p.brand.gold, p.accent, p.brand.emerald].map((c, i) => (
          <View key={i} style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: c }} />
        ))}
      </View>
    </View>

    <View style={{ backgroundColor: p.ui.level2, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12, gap: 8 }}>
      <View style={{ gap: 5 }}>
        <Text allowFontScaling={false} style={{ color: p.text.level5, fontSize: 8, fontWeight: "700", letterSpacing: 0.5 }}>UI SEVİYELERİ</Text>
        <View style={{ flexDirection: "row", gap: 3 }}>
          {uiLevels.map((c, i) => (
            <View key={i} style={{ flex: 1, backgroundColor: c, borderRadius: 8, paddingVertical: 7, alignItems: "center", borderWidth: 1, borderColor: p.ui.level5 + "33" }}>
              <Text allowFontScaling={false} style={{ color: "#ffffff88", fontSize: 8, fontWeight: "700" }}>L{i + 1}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={{ backgroundColor: p.ui.level3, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, gap: 2 }}>
        <Text allowFontScaling={false} style={{ color: p.text.level5, fontSize: 8, fontWeight: "700", letterSpacing: 0.5, marginBottom: 3 }}>METİN SEVİYELERİ</Text>
        <Text allowFontScaling={false} style={{ color: textLevels[0], fontSize: 11, fontWeight: "800", lineHeight: 15 }}>Başlık · Level 1</Text>
        <Text allowFontScaling={false} style={{ color: textLevels[1], fontSize: 10, fontWeight: "600", lineHeight: 14 }}>Birincil İçerik · Level 2</Text>
        <Text allowFontScaling={false} style={{ color: textLevels[2], fontSize: 9, lineHeight: 13 }}>Açıklama metni · Level 3</Text>
        <View style={{ flexDirection: "row", gap: 12, marginTop: 1 }}>
          <Text allowFontScaling={false} style={{ color: textLevels[3], fontSize: 8 }}>Pasif · L4</Text>
          <Text allowFontScaling={false} style={{ color: textLevels[4], fontSize: 8 }}>İpucu · L5</Text>
        </View>
      </View>

      <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
        <View style={{ backgroundColor: p.accent, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 }}>
          <Text allowFontScaling={false} style={{ color: "#fff", fontSize: 9, fontWeight: "700" }}>Accent</Text>
        </View>
        <View style={{ flex: 1, flexDirection: "row", gap: 3, backgroundColor: p.ui.level3, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5 }}>
          {[
            { c: p.brand.gold, l: "G" }, { c: p.brand.emerald, l: "E" },
            { c: p.brand.cyan, l: "C" }, { c: p.brand.purple, l: "P" },
            { c: p.brand.red, l: "R" },  { c: p.brand.green, l: "Gr" },
          ].map(({ c, l }) => (
            <View key={l} style={{ flex: 1, alignItems: "center", gap: 2 }}>
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: c }} />
              <Text allowFontScaling={false} style={{ color: p.text.level5, fontSize: 6.5, fontWeight: "600" }}>{l}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  </View>
);

// ─── ThemeCreatorModal ────────────────────────────────────────────────────────

interface CreatorModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (entry: { label: string; description: string; icon: string; palette: ThemePalette }) => void;
  onUpdate?: (patch: { label: string; description: string; icon: string; palette: ThemePalette }) => void;
  onDelete?: () => void;
  existingTheme?: CustomThemeEntry | null;
}

const ThemeCreatorModal: React.FC<CreatorModalProps> = ({
  visible, onClose, onSave, onUpdate, onDelete, existingTheme,
}) => {
  const theme = useTheme();
  const isEditMode = !!existingTheme;

  const [name,         setName]         = useState("");
  const [description,  setDescription]  = useState("");
  const [selectedIcon, setSelectedIcon] = useState("palette");
  const [isDark,       setIsDark]       = useState(true);

  const [uiBase,      setUiBase]      = useState("#0F172A");
  const [uiBaseIn,    setUiBaseIn]    = useState("0F172A");
  const [uiStep,      setUiStep]      = useState(8);

  const [textBase,    setTextBase]    = useState("#FFFFFF");
  const [textBaseIn,  setTextBaseIn]  = useState("FFFFFF");
  const [textStep,    setTextStep]    = useState(-18);

  const [accent,      setAccent]      = useState("#84B5FF");
  const [accentIn,    setAccentIn]    = useState("84B5FF");

  const [bGold,       setBGold]       = useState("#FFC232");
  const [bGoldIn,     setBGoldIn]     = useState("FFC232");
  const [bEmerald,    setBEmerald]    = useState("#41FFC0");
  const [bEmeraldIn,  setBEmeraldIn]  = useState("41FFC0");
  const [bCyan,       setBCyan]       = useState("#00F7FF");
  const [bCyanIn,     setBCyanIn]     = useState("00F7FF");
  const [bPurple,     setBPurple]     = useState("#ACA2FF");
  const [bPurpleIn,   setBPurpleIn]   = useState("ACA2FF");
  const [bRed,        setBRed]        = useState("#FF5E5E");
  const [bRedIn,      setBRedIn]      = useState("FF5E5E");
  const [bGreen,      setBGreen]      = useState("#68FF54");
  const [bGreenIn,    setBGreenIn]    = useState("68FF54");

  const [showBrand,     setShowBrand]     = useState(false);
  const [iconsExpanded, setIconsExpanded] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const p = existingTheme?.palette ?? Themes.blue;
    const m = existingTheme;
    setName(m?.label ?? "");
    setDescription(m?.description ?? "");
    setSelectedIcon(m?.icon ?? "palette");
    setIsDark(p.statusBar === "light");
    setUiBase(p.ui.level1);    setUiBaseIn(p.ui.level1.replace("#", ""));
    setUiStep(8);
    setTextBase(p.text.level1); setTextBaseIn(p.text.level1.replace("#", ""));
    setTextStep(-18);
    setAccent(p.accent);       setAccentIn(p.accent.replace("#", ""));
    setBGold(p.brand.gold);       setBGoldIn(p.brand.gold.replace("#", ""));
    setBEmerald(p.brand.emerald); setBEmeraldIn(p.brand.emerald.replace("#", ""));
    setBCyan(p.brand.cyan);       setBCyanIn(p.brand.cyan.replace("#", ""));
    setBPurple(p.brand.purple);   setBPurpleIn(p.brand.purple.replace("#", ""));
    setBRed(p.brand.red);         setBRedIn(p.brand.red.replace("#", ""));
    setBGreen(p.brand.green);     setBGreenIn(p.brand.green.replace("#", ""));
    setShowBrand(false);
    setIconsExpanded(false);
  }, [visible, existingTheme]);

  const uiLevels   = useMemo(() => generateLevels5(uiBase,   uiStep),   [uiBase,   uiStep]);
  const textLevels = useMemo(() => generateLevels5(textBase, textStep), [textBase, textStep]);

  const previewPalette: ThemePalette = useMemo(() => ({
    ui:   { level1: uiLevels[0], level2: uiLevels[1], level3: uiLevels[2], level4: uiLevels[3], level5: uiLevels[4] },
    text: { level1: textLevels[0], level2: textLevels[1], level3: textLevels[2], level4: textLevels[3], level5: textLevels[4] },
    brand: { gold: bGold, goldLight: shiftLightness(bGold, 18), emerald: bEmerald, cyan: bCyan, purple: bPurple, red: bRed, green: bGreen },
    glass:           accent + "14",
    accent,
    secondaryAccent: shiftLightness(accent, -15),
    error:   "#EF4444",
    success: "#10B981",
    warning: "#F59E0B",
    statusBar:       isDark ? "light" : "dark",
    shadow:          isDark ? "rgba(0,0,0,0.7)" : "rgba(0,0,0,0.1)",
    glow:            accent + "26",
    borderHighlight: accent,
  }), [uiLevels, textLevels, accent, bGold, bEmerald, bCyan, bPurple, bRed, bGreen, isDark]);

  const canSave = name.trim().length > 0;

  const buildEntry = () => ({
    label:       name.trim(),
    description: description.trim() || "Özel tema",
    icon:        selectedIcon,
    palette:     previewPalette,
  });

  const handleSave = () => {
    if (!canSave) return;
    if (isEditMode && onUpdate) { onUpdate(buildEntry()); }
    else { onSave(buildEntry()); }
    onClose();
  };

  const hexSetter = (set6: (h6: string) => void, setFull: (h: string) => void) => (raw: string) => {
    const c = raw.toUpperCase().replace(/[^0-9A-F]/g, "").slice(0, 6);
    set6(c); if (c.length === 6) setFull("#" + c);
  };

  const stepLabel = (step: number) =>
    step > 0 ? `+${step}% (açılır)` : step < 0 ? `${step}% (koyulaşır)` : "0% (sabit)";

  const renderHexRow = (
    hex6: string, fullColor: string,
    onHex: (r: string) => void,
    placeholder: string,
  ) => (
    <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: theme.ui.level3, borderRadius: 12, borderWidth: 1, borderColor: hex6.length === 6 ? theme.ui.level4 : theme.error + "55", paddingHorizontal: 12, paddingVertical: 9, gap: 8 }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: hex6.length === 6 ? "#" + hex6 : theme.ui.level5, borderWidth: 1, borderColor: theme.ui.level5 }} />
      <Text allowFontScaling={false} style={{ color: theme.text.level4, fontWeight: "700", fontSize: 13 }}>#</Text>
      <TextInput value={hex6} onChangeText={onHex} placeholder={placeholder} placeholderTextColor={theme.text.level5}
        maxLength={6} autoCapitalize="characters" allowFontScaling={false}
        style={{ flex: 1, color: theme.text.level1, fontSize: 14, fontWeight: "700", letterSpacing: 1.5 }} />
    </View>
  );

  const renderStepControl = (step: number, onStep: (v: number) => void, min = -30, max = 30) => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: theme.ui.level3, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 }}>
      <TouchableOpacity onPress={() => onStep(Math.max(min, step - 1))} disabled={step <= min}
        style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: theme.ui.level4, alignItems: "center", justifyContent: "center", opacity: step <= min ? 0.4 : 1 }}>
        <Text allowFontScaling={false} style={{ color: theme.text.level1, fontSize: 18, lineHeight: 22 }}>−</Text>
      </TouchableOpacity>
      <View style={{ flex: 1, alignItems: "center" }}>
        <Text allowFontScaling={false} style={{ color: theme.accent, fontWeight: "800", fontSize: 15 }}>{stepLabel(step)}</Text>
      </View>
      <TouchableOpacity onPress={() => onStep(Math.min(max, step + 1))} disabled={step >= max}
        style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: theme.ui.level4, alignItems: "center", justifyContent: "center", opacity: step >= max ? 0.4 : 1 }}>
        <Text allowFontScaling={false} style={{ color: theme.text.level1, fontSize: 18, lineHeight: 22 }}>+</Text>
      </TouchableOpacity>
    </View>
  );

  const sLabel = (txt: string) => (
    <Text allowFontScaling={false} style={{ color: theme.text.level5, fontSize: 11, fontWeight: "700", letterSpacing: 0.8 }}>{trUpper(txt)}</Text>
  );

  const statusBarH = Platform.OS === "ios" ? 54 : (StatusBar.currentHeight ?? 24) + 14;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: theme.ui.level1 }}>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingTop: statusBarH, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: theme.ui.level3 }}>
          <TouchableOpacity onPress={onClose}
            style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: theme.ui.level3, alignItems: "center", justifyContent: "center" }}>
            <IconSymbol family="Ionicons" name="arrow-back" size={20} color={theme.text.level2} />
          </TouchableOpacity>
          <Text allowFontScaling={false} style={{ flex: 1, color: theme.text.level1, fontWeight: "800", fontSize: 17 }}>
            {isEditMode ? "Temayı Düzenle" : "Tema Oluştur"}
          </Text>
          <TouchableOpacity onPress={handleSave} disabled={!canSave} activeOpacity={0.8}
            style={{ paddingHorizontal: 16, paddingVertical: 9, borderRadius: 12, backgroundColor: canSave ? previewPalette.accent : theme.ui.level4, opacity: canSave ? 1 : 0.45 }}>
            <Text allowFontScaling={false} style={{ color: "#fff", fontWeight: "700", fontSize: 13 }}>
              {isEditMode ? "Güncelle" : "Kaydet"}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={{ paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.ui.level3 }}>
          <ThemePreview p={previewPalette} name={name} icon={selectedIcon} uiLevels={uiLevels} textLevels={textLevels} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 20, gap: 22, paddingBottom: 60 }}>

          <View style={{ gap: 10 }}>
            {sLabel("TEMA BİLGİSİ")}
            <TextInput value={name} onChangeText={setName} placeholder="Tema adı *" placeholderTextColor={theme.text.level5}
              maxLength={20} allowFontScaling={false}
              style={{ backgroundColor: theme.ui.level3, color: theme.text.level1, borderWidth: 1, borderColor: name.trim() ? theme.ui.level4 : theme.error + "60", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontWeight: "600" }} />
            <TextInput value={description} onChangeText={setDescription} placeholder="Kısa açıklama (isteğe bağlı)" placeholderTextColor={theme.text.level5}
              maxLength={40} allowFontScaling={false}
              style={{ backgroundColor: theme.ui.level3, color: theme.text.level1, borderWidth: 1, borderColor: theme.ui.level4, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 }} />
          </View>

          <View style={{ gap: 10 }}>
            {sLabel("İKON")}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {(iconsExpanded ? CREATOR_ICONS : CREATOR_ICONS.slice(0, 4)).map((ic) => {
                const isSel = selectedIcon === ic;
                return (
                  <TouchableOpacity key={ic} onPress={() => setSelectedIcon(ic)}
                    style={{ width: 50, height: 50, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: isSel ? previewPalette.accent + "22" : theme.ui.level3, borderWidth: isSel ? 2 : 1, borderColor: isSel ? previewPalette.accent : theme.ui.level4 }}>
                    <IconSymbol family="MaterialCommunityIcons" name={ic} size={22} color={isSel ? previewPalette.accent : theme.text.level4} />
                  </TouchableOpacity>
                );
              })}
            </View>
            <TouchableOpacity onPress={() => setIconsExpanded((p) => !p)}
              style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 9, borderRadius: 12, backgroundColor: theme.ui.level3, borderWidth: 1, borderColor: theme.ui.level4 }}>
              <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 12, fontWeight: "600" }}>
                {iconsExpanded ? "Daralt" : `Tümünü Göster (${CREATOR_ICONS.length})`}
              </Text>
              <IconSymbol family="Ionicons" name={iconsExpanded ? "chevron-up" : "chevron-down"} size={14} color={theme.text.level4} />
            </TouchableOpacity>
            {sLabel("TEMA MODU")}
            <View style={{ flexDirection: "row", gap: 10 }}>
              {[
                { label: "Koyu", value: true,  icon: "weather-night" },
                { label: "Açık", value: false, icon: "white-balance-sunny" },
              ].map(({ label, value, icon }) => {
                const isSel = isDark === value;
                return (
                  <TouchableOpacity key={label} onPress={() => setIsDark(value)}
                    style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 13, borderRadius: 14, backgroundColor: isSel ? theme.accent + "18" : theme.ui.level3, borderWidth: isSel ? 2 : 1, borderColor: isSel ? theme.accent : theme.ui.level4 }}>
                    <IconSymbol family="MaterialCommunityIcons" name={icon} size={18} color={isSel ? theme.accent : theme.text.level4} />
                    <Text allowFontScaling={false} style={{ color: isSel ? theme.accent : theme.text.level3, fontWeight: isSel ? "700" : "500", fontSize: 14 }}>{label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={{ gap: 10 }}>
            {sLabel("UI ZEMİN RENKLERİ")}
            <Text allowFontScaling={false} style={{ color: theme.text.level5, fontSize: 11 }}>
              Level 1 taban rengi — adım değeriyle sonraki seviyelere geçiş hesaplanır.
            </Text>
            <View style={{ flexDirection: "row", height: 32, borderRadius: 12, overflow: "hidden", gap: 2 }}>
              {uiLevels.map((c, i) => (
                <View key={i} style={{ flex: 1, backgroundColor: c, alignItems: "center", justifyContent: "center" }}>
                  <Text allowFontScaling={false} style={{ color: "#ffffff88", fontSize: 9, fontWeight: "700" }}>{i + 1}</Text>
                </View>
              ))}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
              {UI_PRESETS.map((c) => (
                <TouchableOpacity key={c} onPress={() => { setUiBase(c); setUiBaseIn(c.replace("#", "")); }}
                  style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c, borderWidth: uiBase === c ? 3 : 1, borderColor: uiBase === c ? theme.accent : c + "88", alignItems: "center", justifyContent: "center" }}>
                  {uiBase === c && <IconSymbol family="Ionicons" name="checkmark" size={14} color="#fff" />}
                </TouchableOpacity>
              ))}
            </ScrollView>
            {renderHexRow(uiBaseIn, uiBase, hexSetter(setUiBaseIn, setUiBase), "0F172A")}
            {renderStepControl(uiStep, setUiStep)}
          </View>

          <View style={{ gap: 10 }}>
            {sLabel("METİN RENKLERİ")}
            <Text allowFontScaling={false} style={{ color: theme.text.level5, fontSize: 11 }}>
              Level 1 en parlak/koyu metin. Koyu temada negatif adım önerilir.
            </Text>
            <View style={{ flexDirection: "row", gap: 5, backgroundColor: previewPalette.ui.level2, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 }}>
              {textLevels.map((c, i) => (
                <View key={i} style={{ flex: 1, alignItems: "center", gap: 3 }}>
                  <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: c, borderWidth: 1, borderColor: previewPalette.ui.level4 }} />
                  <Text allowFontScaling={false} style={{ color: c, fontSize: 10, fontWeight: "700" }}>{i + 1}</Text>
                </View>
              ))}
            </View>
            <View style={{ gap: 6 }}>
              <Text allowFontScaling={false} style={{ color: theme.text.level5, fontSize: 10 }}>Koyu temalar için:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
                {TEXT_DARK_PRESETS.map((c) => (
                  <TouchableOpacity key={c} onPress={() => { setTextBase(c); setTextBaseIn(c.replace("#", "")); }}
                    style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c, borderWidth: textBase === c ? 3 : 1, borderColor: textBase === c ? theme.accent : c + "44" }}>
                    {textBase === c && <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><Text style={{ fontSize: 12 }}>✓</Text></View>}
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <Text allowFontScaling={false} style={{ color: theme.text.level5, fontSize: 10 }}>Açık temalar için:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
                {TEXT_LIGHT_PRESETS.map((c) => (
                  <TouchableOpacity key={c} onPress={() => { setTextBase(c); setTextBaseIn(c.replace("#", "")); }}
                    style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c, borderWidth: textBase === c ? 3 : 1, borderColor: textBase === c ? theme.accent : "#aaa" }}>
                    {textBase === c && <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><IconSymbol family="Ionicons" name="checkmark" size={14} color="#fff" /></View>}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
            {renderHexRow(textBaseIn, textBase, hexSetter(setTextBaseIn, setTextBase), "FFFFFF")}
            {renderStepControl(textStep, setTextStep)}
          </View>

          <View style={{ gap: 10 }}>
            {sLabel("VURGU RENGİ (ACCENT)")}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {ACCENT_PRESETS.map((c) => (
                <TouchableOpacity key={c} onPress={() => { setAccent(c); setAccentIn(c.replace("#", "")); }}
                  style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c, borderWidth: accent === c ? 3 : 1.5, borderColor: accent === c ? "#fff" : c + "88", alignItems: "center", justifyContent: "center" }}>
                  {accent === c && <IconSymbol family="Ionicons" name="checkmark" size={16} color="#fff" />}
                </TouchableOpacity>
              ))}
            </View>
            {renderHexRow(accentIn, accent, hexSetter(setAccentIn, setAccent), "84B5FF")}
          </View>

          <View style={{ gap: 10 }}>
            <TouchableOpacity onPress={() => setShowBrand((p) => !p)}
              style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: theme.ui.level3, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: theme.ui.level4 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                {sLabel("BRAND RENKLERİ")}
                <View style={{ flexDirection: "row", gap: 4 }}>
                  {[bGold, bEmerald, bCyan, bPurple, bRed, bGreen].map((c, i) => (
                    <View key={i} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c }} />
                  ))}
                </View>
              </View>
              <IconSymbol family="Ionicons" name={showBrand ? "chevron-up" : "chevron-down"} size={16} color={theme.text.level4} />
            </TouchableOpacity>

            {showBrand && (
              <View style={{ gap: 12, backgroundColor: theme.ui.level3, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: theme.ui.level4 }}>
                {([
                  { label: "Gold (Altın)",      hex6: bGoldIn,    full: bGold,    onH: hexSetter(setBGoldIn,    setBGold),    ph: "FFC232" },
                  { label: "Emerald (Zümrüt)",  hex6: bEmeraldIn, full: bEmerald, onH: hexSetter(setBEmeraldIn, setBEmerald), ph: "41FFC0" },
                  { label: "Cyan (Camgöbeği)",  hex6: bCyanIn,    full: bCyan,    onH: hexSetter(setBCyanIn,    setBCyan),    ph: "00F7FF" },
                  { label: "Purple (Mor)",       hex6: bPurpleIn,  full: bPurple,  onH: hexSetter(setBPurpleIn,  setBPurple),  ph: "ACA2FF" },
                  { label: "Red (Kırmızı)",      hex6: bRedIn,     full: bRed,     onH: hexSetter(setBRedIn,     setBRed),     ph: "FF5E5E" },
                  { label: "Green (Yeşil)",      hex6: bGreenIn,   full: bGreen,   onH: hexSetter(setBGreenIn,   setBGreen),   ph: "68FF54" },
                ] as const).map(({ label, hex6, full, onH, ph }) => (
                  <View key={label} style={{ gap: 5 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: hex6.length === 6 ? "#" + hex6 : theme.ui.level5 }} />
                      <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 11, fontWeight: "600" }}>{label}</Text>
                    </View>
                    {renderHexRow(hex6, full, onH as any, ph)}
                  </View>
                ))}
              </View>
            )}
          </View>

          <TouchableOpacity onPress={handleSave} disabled={!canSave} activeOpacity={0.8}
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 16, borderRadius: 18, backgroundColor: canSave ? previewPalette.accent : theme.ui.level4, opacity: canSave ? 1 : 0.55 }}>
            <IconSymbol family="MaterialCommunityIcons" name="content-save" size={20} color={canSave ? "#fff" : theme.text.level5} />
            <Text allowFontScaling={false} style={{ color: canSave ? "#fff" : theme.text.level5, fontWeight: "800", fontSize: 16 }}>
              {isEditMode ? "Değişiklikleri Kaydet" : "Temayı Kaydet"}
            </Text>
          </TouchableOpacity>

          {isEditMode && onDelete && (
            <TouchableOpacity onPress={() => {
              const { Alert } = require("react-native");
              Alert.alert("Temayı Sil", `"${name}" silinsin mi? Bu işlem geri alınamaz.`, [
                { text: "İptal", style: "cancel" },
                { text: "Sil", style: "destructive", onPress: onDelete },
              ]);
            }} activeOpacity={0.8}
              style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 16, backgroundColor: theme.error + "18", borderWidth: 1, borderColor: theme.error + "44" }}>
              <IconSymbol family="MaterialCommunityIcons" name="trash-can-outline" size={18} color={theme.error} />
              <Text allowFontScaling={false} style={{ color: theme.error, fontWeight: "700", fontSize: 14 }}>Temayı Sil</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default ThemeCreatorModal;
