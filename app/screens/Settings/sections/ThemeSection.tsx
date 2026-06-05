import IconSymbol from "@/components/IconSymbol";
import { useCustomThemes } from "@/context/CustomThemesContext";
import { useSettings } from "@/context/SettingsContext";
import { useTheme } from "@/hooks/useTheme";
import { ThemeType } from "@/theme/Theme";
import React, { useState } from "react";
import { Alert, Modal, Pressable, Text, TouchableOpacity, View } from "react-native";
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
  const [creatorVisible, setCreatorVisible] = useState(false);
  const [editingTheme, setEditingTheme] = useState<import("@/context/CustomThemesContext").CustomThemeEntry | null>(null);
  const [themeOptionsKey, setThemeOptionsKey] = useState<string | null>(null);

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

      {/* Başlık */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: theme.accent + "18" }}>
          <IconSymbol name="theme-light-dark" family="MaterialCommunityIcons" size={20} color={theme.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text allowFontScaling={false} style={{ color: theme.text.level1, fontSize: 16, fontWeight: "800" }}>Tema Ayarı</Text>
          <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 12, marginTop: 2, fontWeight: "500" }}>
            Renk düzenini uygulamanın tamamına uygula
          </Text>
        </View>
      </View>

      {/* Aktif Tema */}
      <View style={{ flexDirection: "row", alignItems: "center", borderRadius: 16, borderWidth: 1, padding: 12, marginBottom: 12, gap: 12, backgroundColor: sel.ui.level2, borderColor: sel.ui.level4 }}>
        <View style={{ width: 38, height: 38, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: sel.accent + "18" }}>
          <IconSymbol family="MaterialCommunityIcons" name={selectedMeta.icon} size={20} color={sel.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text allowFontScaling={false} style={{ color: sel.text.level1, fontSize: 16, fontWeight: "900" }}>{selectedMeta.label}</Text>
          <Text allowFontScaling={false} numberOfLines={1} style={{ color: sel.text.level4, fontSize: 11, fontWeight: "500", marginTop: 2 }}>{selectedMeta.description}</Text>
        </View>
        <View style={{ flexDirection: "row", width: 54, height: 24, borderRadius: 12, overflow: "hidden" }}>
          {[sel.ui.level1, sel.ui.level3, sel.accent].map((c, i) => (
            <View key={i} style={{ flex: 1, backgroundColor: c }} />
          ))}
        </View>
      </View>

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
          const { key, label, icon } = entry;
          const isCustom = "isCustom" in entry && entry.isCustom;
          const p = resolvePalette(key);
          const isSelected = selectedKey === key;
          const isPinned = pinnedKeys.includes(key);
          return (
            <TouchableOpacity key={key}
              onPress={() => { updateSetting("theme", key as ThemeType); recordUsage(key); }}
              activeOpacity={0.82}
              style={[
                { width: "31%", minHeight: 96, borderRadius: 16, padding: 12, borderWidth: isSelected ? 2 : 1, overflow: "hidden", shadowOpacity: 0, elevation: 0, backgroundColor: p.ui.level1, borderColor: isSelected ? p.borderHighlight : p.ui.level4 },
              ]}
            >
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <View style={{ width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: p.accent + "22" }}>
                  <IconSymbol family="MaterialCommunityIcons" name={icon} size={16} color={p.accent} />
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <TouchableOpacity onPress={() => togglePin(key)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 6 }}>
                    <IconSymbol family="MaterialCommunityIcons" name={isPinned ? "star" : "star-outline"} size={13} color={isPinned ? "#FACC15" : p.ui.level5} />
                  </TouchableOpacity>
                  <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, alignItems: "center", justifyContent: "center", borderColor: isSelected ? p.accent : p.ui.level5, backgroundColor: isSelected ? p.accent : "transparent" }}>
                    {isSelected && <IconSymbol family="Ionicons" name="checkmark" size={10} color={p.ui.level1} />}
                  </View>
                </View>
              </View>
              <View style={{ flexDirection: "row", height: 24, borderRadius: 10, overflow: "hidden", marginBottom: 9 }}>
                {[p.ui.level2, p.ui.level3, p.accent].map((c, i) => (
                  <View key={i} style={{ flex: 1, backgroundColor: c }} />
                ))}
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Text allowFontScaling={false} numberOfLines={1} style={{ color: p.text.level1, fontSize: 12, fontWeight: "800", textAlign: "center", flex: 1 }}>{label}</Text>
                {isCustom && (
                  <TouchableOpacity hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} onPress={() => setThemeOptionsKey(key)}>
                    <View style={{ paddingHorizontal: 5, paddingVertical: 2, borderRadius: 5, backgroundColor: p.ui.level3 }}>
                      <Text style={{ color: p.text.level5, fontSize: 7, fontWeight: "800" }}>ÖZEL</Text>
                    </View>
                  </TouchableOpacity>
                )}
              </View>
            </TouchableOpacity>
          );
        })}

        {showAllThemes && (
          <TouchableOpacity onPress={() => setCreatorVisible(true)} activeOpacity={0.82}
            style={{ width: "31%", minHeight: 96, borderRadius: 16, padding: 12, borderWidth: 1, backgroundColor: theme.ui.level3, borderColor: theme.accent + "44", borderStyle: "dashed", alignItems: "center", justifyContent: "center" }}>
            <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: theme.accent + "18", alignItems: "center", justifyContent: "center", marginBottom: 6 }}>
              <IconSymbol family="MaterialCommunityIcons" name="plus" size={18} color={theme.accent} />
            </View>
            <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 10, fontWeight: "700", textAlign: "center" }}>{"Tema\nOluştur"}</Text>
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
    </View>
  );
};

export default ThemeSection;
