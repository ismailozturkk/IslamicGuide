import IconSymbol from "@/components/IconSymbol";
import { useSettings } from "@/context/SettingsContext";
import { useTheme } from "@/hooks/useTheme";
import { LanguageCode } from "@/language/i18n";
import React, { useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Toast from "react-native-toast-message";
import { useWorship } from "../../../../context/WorshipContext";

const LANGUAGES: { code: LanguageCode; label: string; nativeLabel: string; flag: string; rtl: boolean; active: boolean }[] = [
  { code: "tr", label: "Türkçe",    nativeLabel: "Türkçe",           flag: "🇹🇷", rtl: false, active: true },
  { code: "en", label: "English",   nativeLabel: "English",          flag: "🇬🇧", rtl: false, active: true },
  { code: "ar", label: "Arapça",    nativeLabel: "العربية",          flag: "🇸🇦", rtl: true,  active: false },
  { code: "id", label: "Endonezce", nativeLabel: "Bahasa Indonesia",  flag: "🇮🇩", rtl: false, active: false },
  { code: "ur", label: "Urduca",    nativeLabel: "اردو",             flag: "🇵🇰", rtl: true,  active: false },
  { code: "bn", label: "Bengalce",  nativeLabel: "বাংলা",            flag: "🇧🇩", rtl: false, active: false },
  { code: "fa", label: "Farsça",    nativeLabel: "فارسی",            flag: "🇮🇷", rtl: true,  active: false },
  { code: "fr", label: "Fransızca", nativeLabel: "Français",         flag: "🇫🇷", rtl: false, active: false },
];

const LanguageSection = ({ sectionStyle }: { sectionStyle: any }) => {
  const theme = useTheme();
  const { settingsState: settings, updateSetting } = useSettings();
  const { loadAsmaulHusna } = useWorship();
  const [langModalVisible, setLangModalVisible] = useState(false);

  const handleLanguageSelect = async (code: LanguageCode) => {
    await updateSetting("language", code);
    setLangModalVisible(false);
    const lang = LANGUAGES.find((l) => l.code === code);
    Toast.show({ type: "success", text1: `${lang?.flag ?? ""} ${lang?.nativeLabel ?? code} dili seçildi.` });
    loadAsmaulHusna(code);
  };

  return (
    <>
      <TouchableOpacity style={sectionStyle} onPress={() => setLangModalVisible(true)} activeOpacity={0.75}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <IconSymbol name="language" family="FontAwesome" size={18} color={theme.accent} />
            <View>
              <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "600", fontSize: 14 }}>Dil Seçimi</Text>
              <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 11, marginTop: 1 }}>
                {LANGUAGES.find((l) => l.code === settings.language)?.flag}{" "}
                {LANGUAGES.find((l) => l.code === settings.language)?.nativeLabel ?? "Türkçe"}
              </Text>
            </View>
          </View>
          <IconSymbol name="chevron-right" family="FontAwesome" size={14} color={theme.text.level4} />
        </View>
      </TouchableOpacity>

      <Modal visible={langModalVisible} transparent animationType="slide" onRequestClose={() => setLangModalVisible(false)}>
        <Pressable style={styles.langOverlay(theme)} onPress={() => setLangModalVisible(false)}>
          <Pressable style={styles.langSheet(theme)} onPress={(e) => e.stopPropagation()}>
            <View style={styles.langHandle(theme)} />
            <Text allowFontScaling={false} style={styles.langSheetTitle(theme)}>Dil Seç</Text>
            <Text allowFontScaling={false} style={styles.langSheetSub(theme)}>Choose Language • اختر اللغة</Text>
            <FlatList
              data={LANGUAGES}
              keyExtractor={(item) => item.code}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingBottom: 16 }}
              renderItem={({ item }) => {
                const isSelected = settings.language === item.code;
                const isDisabled = !item.active;
                return (
                  <TouchableOpacity
                    style={[
                      styles.langItem(theme),
                      isSelected && { borderColor: theme.accent, backgroundColor: theme.accent + "14" },
                      isDisabled && { opacity: 0.45 },
                    ]}
                    onPress={() => !isDisabled && handleLanguageSelect(item.code)}
                    activeOpacity={isDisabled ? 1 : 0.7}
                    disabled={isDisabled}
                  >
                    <Text style={[{ fontSize: 28 }, isDisabled && { opacity: 0.6 }]}>{item.flag}</Text>
                    <View style={{ flex: 1 }}>
                      <Text allowFontScaling={false} style={[
                        { color: theme.text.level1, fontSize: 16, fontWeight: "700" },
                        item.rtl && { textAlign: "right" },
                        isSelected && { color: theme.accent },
                        isDisabled && { color: theme.text.level4 },
                      ]}>
                        {item.nativeLabel}
                      </Text>
                      <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 11, marginTop: 2 }}>
                        {item.label}
                      </Text>
                    </View>
                    {isDisabled ? (
                      <View style={{ paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8, backgroundColor: theme.ui.level4, borderWidth: 1, borderColor: theme.ui.level5 }}>
                        <Text allowFontScaling={false} style={{ color: theme.text.level5, fontSize: 9, fontWeight: "700", letterSpacing: 0.3 }}>YAKINDA</Text>
                      </View>
                    ) : isSelected ? (
                      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: theme.accent, alignItems: "center", justifyContent: "center" }}>
                        <IconSymbol name="check" family="FontAwesome" size={10} color="#fff" />
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

export default LanguageSection;

const styles = {
  langOverlay: (theme: any) => ({ flex: 1, backgroundColor: "#00000088", justifyContent: "flex-end" as const }),
  langSheet: (theme: any) => ({ backgroundColor: theme.ui.level2, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingBottom: 40, maxHeight: "75%" as any }),
  langHandle: (theme: any) => ({ width: 40, height: 4, borderRadius: 2, backgroundColor: theme.ui.level4, alignSelf: "center" as const, marginTop: 12, marginBottom: 20 }),
  langSheetTitle: (theme: any) => ({ color: theme.text.level1, fontSize: 20, fontWeight: "800" as const, marginBottom: 4 }),
  langSheetSub: (theme: any) => ({ color: theme.text.level4, fontSize: 12, marginBottom: 20 }),
  langItem: (theme: any) => ({ flexDirection: "row" as const, alignItems: "center" as const, gap: 14, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 16, borderWidth: 1, borderColor: theme.ui.level3, backgroundColor: theme.ui.level3 }),
};
