import IconSymbol from "@/components/IconSymbol";
import SwitchToggle from "@/components/SwitchToggle";
import { useCustomThemes } from "@/context/CustomThemesContext";
import { useSettings } from "@/context/SettingsContext";
import { useTheme } from "@/hooks/useTheme";
import { ThemeType } from "@/theme/Theme";
import React, { useState } from "react";
import { Alert, Modal, Pressable, Text, TouchableOpacity, View } from "react-native";
import Collapsible from "react-native-collapsible";
import ThemeCreatorModal from "../ThemeCreatorModal";

const THEME_LIST: { key: ThemeType; label: string; description: string; icon: string }[] = [
  { key: "blue",        label: "Mavi",    description: "Dengeli koyu arayüz",   icon: "weather-night" },
  { key: "black",       label: "Gece",    description: "AMOLED + altın vurgu",  icon: "moon-waning-crescent" },
  { key: "green",       label: "Zümrüt",  description: "Sakin yeşil tonlar",    icon: "leaf" },
  { key: "gold",        label: "Altın",   description: "Sıcak ve klasik",       icon: "star-four-points" },
  { key: "purple",      label: "Mistik",  description: "Kadife gece hissi",     icon: "creation" },
  { key: "kaaba",       label: "Kabe",    description: "Siyah ve güçlü altın", icon: "cube-outline" },
  { key: "mushaf",      label: "Mushaf",  description: "Krem sayfa hissi",      icon: "book-open-page-variant" },
  { key: "white",       label: "Beyaz",   description: "Aydınlık ve sade",      icon: "white-balance-sunny" },
  { key: "maroon",      label: "Bordo",   description: "Derin sıcak tonlar",    icon: "cards-heart" },
  { key: "turquoise",   label: "Turkuaz", description: "Ferah modern vurgu",    icon: "waves" },
  { key: "medinaNight", label: "Medine",  description: "Yeşil gece teması",     icon: "mosque" },
];

const ThemeSection = ({ sectionStyle }: { sectionStyle: any }) => {
  const theme = useTheme();
  const { settingsState: settings, updateSetting } = useSettings();
  const { customThemes, pinnedKeys, topThemeKeys, togglePin, recordUsage, resolvePalette, saveCustomTheme, updateCustomTheme, deleteCustomTheme } = useCustomThemes();
  const [showAllThemes, setShowAllThemes] = useState(false);
  const [showAllWidgetThemes, setShowAllWidgetThemes] = useState(false);
  const [creatorVisible, setCreatorVisible] = useState(false);
  const [editingTheme, setEditingTheme] = useState<import("@/context/CustomThemesContext").CustomThemeEntry | null>(null);
  const [themeOptionsKey, setThemeOptionsKey] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  const selectedKey = settings.theme ?? "blue";
  const hasPinned = pinnedKeys.length > 0;

  const ALL_ENTRIES = [
    ...THEME_LIST,
    ...customThemes.map((ct) => ({ key: ct.key, label: ct.label, description: ct.description, icon: ct.icon, isCustom: true as const })),
  ];

  const collapsedKeys = topThemeKeys.length > 0 ? topThemeKeys : ["blue", "purple", "green"];
  const visibleEntries = showAllThemes ? ALL_ENTRIES : ALL_ENTRIES.filter((e) => collapsedKeys.includes(e.key));
  const selectedMeta = ALL_ENTRIES.find((t) => t.key === selectedKey) ?? THEME_LIST[0];
  const sel = resolvePalette(selectedKey);

  // Widget teması (uygulama temasından ayrı tutulabilir)
  const widgetSeparate = settings.widgetThemeSeparate ?? false;
  const widgetSelectedKey = settings.widgetTheme ?? selectedKey;
  const widgetVisibleEntries = showAllWidgetThemes
    ? ALL_ENTRIES
    : ALL_ENTRIES.filter(
        (e) => collapsedKeys.includes(e.key) || e.key === widgetSelectedKey,
      );

  return (
    <View style={sectionStyle}>
      <ThemeCreatorModal
        visible={creatorVisible}
        existingTheme={editingTheme}
        onClose={() => { setCreatorVisible(false); setEditingTheme(null); }}
        onSave={async (entry) => {
          const key = await saveCustomTheme(entry);
          updateSetting("theme", key as ThemeType);
          recordUsage(key);
        }}
        onUpdate={async (patch) => {
          if (!editingTheme) return;
          await updateCustomTheme(editingTheme.key, patch);
        }}
        onDelete={editingTheme ? () => {
          deleteCustomTheme(editingTheme.key);
          if (settings.theme === editingTheme.key) updateSetting("theme", "blue");
          if (settings.widgetTheme === editingTheme.key) updateSetting("widgetTheme", "blue" as ThemeType);
          setCreatorVisible(false);
          setEditingTheme(null);
        } : undefined}
      />

      {themeOptionsKey && (() => {
        const ct = customThemes.find((t) => t.key === themeOptionsKey);
        if (!ct) return null;
        const cp = ct.palette;
        return (
          <Modal visible transparent animationType="fade" onRequestClose={() => setThemeOptionsKey(null)}>
            <Pressable style={{ flex: 1, backgroundColor: "#000000bb", alignItems: "center", justifyContent: "center", padding: 28 }} onPress={() => setThemeOptionsKey(null)}>
              <Pressable onPress={(e) => e.stopPropagation()} style={{ width: "100%", backgroundColor: theme.ui.level2, borderRadius: 24, overflow: "hidden", borderWidth: 1.5, borderColor: cp.accent + "44" }}>
                <View style={{ height: 6, flexDirection: "row" }}>
                  {[cp.ui.level1, cp.ui.level2, cp.ui.level3, cp.accent, cp.brand.gold, cp.brand.emerald].map((c, i) => (
                    <View key={i} style={{ flex: 1, backgroundColor: c }} />
                  ))}
                </View>
                <View style={{ padding: 20, gap: 14 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
                    <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: cp.accent + "20", alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: cp.accent + "44" }}>
                      <IconSymbol family="MaterialCommunityIcons" name={ct.icon} size={24} color={cp.accent} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "800", fontSize: 17 }}>{ct.label}</Text>
                      <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 12, marginTop: 2 }}>{ct.description || "Özel tema"}</Text>
                    </View>
                    <TouchableOpacity onPress={() => setThemeOptionsKey(null)} style={{ padding: 7, borderRadius: 10, backgroundColor: theme.ui.level3 }}>
                      <IconSymbol family="Ionicons" name="close" size={16} color={theme.text.level3} />
                    </TouchableOpacity>
                  </View>

                  <View style={{ gap: 4 }}>
                    <View style={{ flexDirection: "row", gap: 2, height: 10, borderRadius: 8, overflow: "hidden" }}>
                      {[cp.ui.level1, cp.ui.level2, cp.ui.level3, cp.ui.level4, cp.ui.level5].map((c, i) => (
                        <View key={i} style={{ flex: 1, backgroundColor: c }} />
                      ))}
                    </View>
                    <View style={{ flexDirection: "row", gap: 4, alignItems: "center" }}>
                      <View style={{ flex: 2, height: 8, borderRadius: 4, backgroundColor: cp.accent }} />
                      {[cp.brand.gold, cp.brand.emerald, cp.brand.cyan, cp.brand.purple, cp.brand.red, cp.brand.green].map((c, i) => (
                        <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: c }} />
                      ))}
                    </View>
                  </View>

                  <TouchableOpacity onPress={() => { setEditingTheme(ct); setCreatorVisible(true); setThemeOptionsKey(null); }} activeOpacity={0.8}
                    style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 14, borderRadius: 16, backgroundColor: theme.accent + "18", borderWidth: 1.5, borderColor: theme.accent + "33" }}>
                    <IconSymbol family="MaterialCommunityIcons" name="pencil" size={18} color={theme.accent} />
                    <Text allowFontScaling={false} style={{ color: theme.accent, fontWeight: "700", fontSize: 15 }}>Düzenle</Text>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => {
                    Alert.alert("Temayı Sil", `"${ct.label}" kalıcı olarak silinecek. Devam edilsin mi?`, [
                      { text: "İptal", style: "cancel" },
                      { text: "Sil", style: "destructive", onPress: () => {
                        deleteCustomTheme(ct.key);
                        if (settings.theme === ct.key) updateSetting("theme", "blue" as ThemeType);
                        if (settings.widgetTheme === ct.key) updateSetting("widgetTheme", "blue" as ThemeType);
                        setThemeOptionsKey(null);
                      }},
                    ]);
                  }} activeOpacity={0.8}
                    style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 14, borderRadius: 16, backgroundColor: theme.error + "15", borderWidth: 1.5, borderColor: theme.error + "33" }}>
                    <IconSymbol family="MaterialCommunityIcons" name="trash-can-outline" size={18} color={theme.error} />
                    <Text allowFontScaling={false} style={{ color: theme.error, fontWeight: "700", fontSize: 15 }}>Temayı Sil</Text>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => setThemeOptionsKey(null)} style={{ alignItems: "center", paddingVertical: 6 }}>
                    <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 13 }}>İptal</Text>
                  </TouchableOpacity>
                </View>
              </Pressable>
            </Pressable>
          </Modal>
        );
      })()}

      <TouchableOpacity 
        activeOpacity={0.7} 
        onPress={() => setIsExpanded(!isExpanded)}
        style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: theme.accent + "18" }}>
            <IconSymbol name="theme-light-dark" family="MaterialCommunityIcons" size={20} color={theme.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text allowFontScaling={false} style={{ color: theme.text.level1, fontSize: 16, fontWeight: "800" }}>Tema Ayarı</Text>
            <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 12, marginTop: 2, fontWeight: "500" }}>
              Renk düzenini belirleyin
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: sel.ui.level2, paddingHorizontal: 6, paddingVertical: 4, borderRadius: 10, borderWidth: 1, borderColor: sel.ui.level4 }}>
            <View style={{ flexDirection: "row", width: 24, height: 12, borderRadius: 6, overflow: "hidden" }}>
              {[sel.ui.level1, sel.ui.level3, sel.accent].map((c, i) => (
                <View key={i} style={{ flex: 1, backgroundColor: c }} />
              ))}
            </View>
            <Text allowFontScaling={false} style={{ color: sel.text.level1, fontSize: 11, fontWeight: "700" }}>{selectedMeta.label}</Text>
          </View>
          <IconSymbol name={isExpanded ? "chevron-up" : "chevron-down"} family="Ionicons" size={20} color={theme.text.level4} />
        </View>
      </TouchableOpacity>

      <Collapsible collapsed={!isExpanded}>
        <View style={{ paddingTop: 16, marginTop: 12, borderTopWidth: 1, borderTopColor: theme.ui.level3 }}>
          {!showAllThemes && topThemeKeys.length > 0 && (
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8, gap: 5 }}>
              <IconSymbol family="MaterialCommunityIcons" name={hasPinned ? "star" : "trending-up"} size={11} color={theme.text.level5} />
              <Text allowFontScaling={false} style={{ color: theme.text.level5, fontSize: 10, fontWeight: "700", letterSpacing: 0.5 }}>
                {hasPinned ? "SABİTLENMİŞ" : "EN ÇOK KULLANILAN"}
              </Text>
            </View>
          )}

          {/* Tema Grid */}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {visibleEntries.map((entry) => {
              const { key, label } = entry;
              const isCustom = "isCustom" in entry && entry.isCustom;
              const p = resolvePalette(key);
              const isSelected = selectedKey === key;
              const isPinned = pinnedKeys.includes(key);
              return (
                <TouchableOpacity key={key}
                  onPress={() => { updateSetting("theme", key as ThemeType); recordUsage(key); }}
                  activeOpacity={0.82}
                  style={{ width: "31%", borderRadius: 12, padding: 8, borderWidth: isSelected ? 1.5 : 1, overflow: "hidden", backgroundColor: p.ui.level1, borderColor: isSelected ? p.borderHighlight : p.ui.level4 }}
                >
                  <View style={{ flexDirection: "row", height: 16, borderRadius: 8, overflow: "hidden", marginBottom: 7 }}>
                    {[p.ui.level2, p.ui.level3, p.accent].map((c, i) => (
                      <View key={i} style={{ flex: 1, backgroundColor: c }} />
                    ))}
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                    <TouchableOpacity onPress={() => togglePin(key)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 4 }}>
                      <IconSymbol family="MaterialCommunityIcons" name={isPinned ? "star" : "star-outline"} size={12} color={isPinned ? "#FACC15" : p.ui.level5} />
                    </TouchableOpacity>
                    <Text allowFontScaling={false} numberOfLines={1} style={{ flex: 1, color: p.text.level1, fontSize: 11, fontWeight: "700" }}>{label}</Text>
                    {isCustom ? (
                      <TouchableOpacity hitSlop={{ top: 8, bottom: 8, left: 4, right: 6 }} onPress={() => setThemeOptionsKey(key)}>
                        <IconSymbol family="MaterialCommunityIcons" name="dots-horizontal" size={14} color={isSelected ? p.accent : p.text.level5} />
                      </TouchableOpacity>
                    ) : isSelected ? (
                      <View style={{ width: 14, height: 14, borderRadius: 7, alignItems: "center", justifyContent: "center", backgroundColor: p.accent }}>
                        <IconSymbol family="Ionicons" name="checkmark" size={9} color={p.ui.level1} />
                      </View>
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            })}

            {showAllThemes && (
              <TouchableOpacity onPress={() => setCreatorVisible(true)} activeOpacity={0.82}
                style={{ width: "31%", minHeight: 55, borderRadius: 12, padding: 8, borderWidth: 1, backgroundColor: theme.ui.level3, borderColor: theme.accent + "44", borderStyle: "dashed", alignItems: "center", justifyContent: "center", gap: 3 }}>
                <IconSymbol family="MaterialCommunityIcons" name="plus" size={18} color={theme.accent} />
                <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 10, fontWeight: "700", textAlign: "center" }}>Oluştur</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Genişlet / Daralt */}
          <TouchableOpacity activeOpacity={0.82} onPress={() => setShowAllThemes((prev) => !prev)}
            style={{ marginTop: 12, minHeight: 42, borderRadius: 14, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: theme.ui.level3, borderColor: theme.ui.level4 }}>
            <Text allowFontScaling={false} style={{ color: theme.text.level2, fontSize: 13, fontWeight: "800" }}>
              {showAllThemes ? "Daha az göster" : "Daha fazla tema"}
            </Text>
            <IconSymbol family="Ionicons" name={showAllThemes ? "chevron-up" : "chevron-down"} size={17} color={theme.accent} />
          </TouchableOpacity>

          {/* ── Widget için ayrı tema ───────────────────────────────── */}
          <View style={{ marginTop: 18, paddingTop: 16, borderTopWidth: 1, borderTopColor: theme.ui.level3 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: theme.accent + "18" }}>
                  <IconSymbol name="widgets-outline" family="MaterialCommunityIcons" size={20} color={theme.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text allowFontScaling={false} style={{ color: theme.text.level1, fontSize: 15, fontWeight: "800" }}>Widget için ayrı tema</Text>
                  <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 12, marginTop: 2, fontWeight: "500" }}>
                    Ana ekran widget’ları farklı bir tema kullansın
                  </Text>
                </View>
              </View>
              <SwitchToggle
                value={widgetSeparate}
                onValueChange={(v) => updateSetting("widgetThemeSeparate", v)}
              />
            </View>

            <Collapsible collapsed={!widgetSeparate}>
              <View style={{ marginTop: 14 }}>
                {/* Widget Tema Grid */}
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                  {widgetVisibleEntries.map((entry) => {
                    const { key, label } = entry;
                    const p = resolvePalette(key);
                    const isSelected = widgetSelectedKey === key;
                    return (
                      <TouchableOpacity key={key}
                        onPress={() => updateSetting("widgetTheme", key as ThemeType)}
                        activeOpacity={0.82}
                        style={{ width: "31%", borderRadius: 12, padding: 8, borderWidth: isSelected ? 1.5 : 1, overflow: "hidden", backgroundColor: p.ui.level1, borderColor: isSelected ? p.borderHighlight : p.ui.level4 }}
                      >
                        <View style={{ flexDirection: "row", height: 16, borderRadius: 8, overflow: "hidden", marginBottom: 7 }}>
                          {[p.ui.level2, p.ui.level3, p.accent].map((c, i) => (
                            <View key={i} style={{ flex: 1, backgroundColor: c }} />
                          ))}
                        </View>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                          <Text allowFontScaling={false} numberOfLines={1} style={{ flex: 1, color: p.text.level1, fontSize: 11, fontWeight: "700" }}>{label}</Text>
                          {isSelected && (
                            <View style={{ width: 14, height: 14, borderRadius: 7, alignItems: "center", justifyContent: "center", backgroundColor: p.accent }}>
                              <IconSymbol family="Ionicons" name="checkmark" size={9} color={p.ui.level1} />
                            </View>
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Genişlet / Daralt */}
                <TouchableOpacity activeOpacity={0.82} onPress={() => setShowAllWidgetThemes((prev) => !prev)}
                  style={{ marginTop: 12, minHeight: 42, borderRadius: 14, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: theme.ui.level3, borderColor: theme.ui.level4 }}>
                  <Text allowFontScaling={false} style={{ color: theme.text.level2, fontSize: 13, fontWeight: "800" }}>
                    {showAllWidgetThemes ? "Daha az göster" : "Daha fazla tema"}
                  </Text>
                  <IconSymbol family="Ionicons" name={showAllWidgetThemes ? "chevron-up" : "chevron-down"} size={17} color={theme.accent} />
                </TouchableOpacity>
              </View>
            </Collapsible>
          </View>
        </View>
      </Collapsible>
    </View>
  );
};

export default ThemeSection;
