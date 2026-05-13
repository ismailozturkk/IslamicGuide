import IconSymbol from "@/components/IconSymbol";
import { useQuran } from "@/context/QuranContext";
import { useSettings } from "@/context/SettingsContext";
import { useTheme } from "@/hooks/useTheme";
import quranPages from "@/json/QuranByPages.json";
import quranInfo from "@/json/QuranInfo.json";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const MUSHAF_THEME_KEY = "mushaf_theme";

// ─── Mushaf Tema Tipleri ─────────────────────────────────
type MushafThemeKey = "default" | "cream" | "night" | "ocean";

interface MushafColors {
  screenBg: string;
  text: string;
  ayahStop: string;
  bismillah: string;
  suraHeaderBg: string;
  suraHeaderBorder: string;
  suraHeaderText: string;
  barBg: string;
  barBorder: string;
  barText: string;
  barIcon: string;
  barIconAlt: string;
}

const THEME_OPTIONS: Array<{
  key: MushafThemeKey;
  label: string;
  bg: string;
  textColor: string;
}> = [
  { key: "default", label: "Varsayılan", bg: "", textColor: "" },
  { key: "cream", label: "Krem", bg: "#FFF8E7", textColor: "#1A0A00" },
  { key: "night", label: "Gece", bg: "#03040eff", textColor: "#D4AF37" },
  { key: "ocean", label: "Okyanus", bg: "#0A1628", textColor: "#81D4FA" },
];

// ─── FullMushaf ──────────────────────────────────────────
const FullMushaf = () => {
  const { savedPage, isLoaded, setCurrentPage, currentPage, loadSavedPage } =
    useQuran();
  const { settingsState: settings } = useSettings();
  const theme = useTheme();

  const flatListRef = useRef<FlatList>(null);

  const [fontSize, setFontSize] = useState<number>(24);
  const [isJumpModalVisible, setIsJumpModalVisible] = useState(false);
  const [jumpPageInput, setJumpPageInput] = useState("");
  const [isThemeModalVisible, setIsThemeModalVisible] = useState(false);
  const [mushafTheme, setMushafTheme] = useState<MushafThemeKey>("default");

  // Kayıtlı tema yükle
  useEffect(() => {
    AsyncStorage.getItem(MUSHAF_THEME_KEY).then((saved) => {
      if (saved) setMushafTheme(saved as MushafThemeKey);
    });
  }, []);

  // Tema değiştir ve kaydet
  const handleSelectTheme = async (key: MushafThemeKey) => {
    setMushafTheme(key);
    setIsThemeModalVisible(false);
    await AsyncStorage.setItem(MUSHAF_THEME_KEY, key);
  };

  // ─── Aktif tema renkleri ───────────────────────────────
  const mc: MushafColors = (() => {
    switch (mushafTheme) {
      case "cream":
        return {
          screenBg: "#FFF8E7",
          text: "#1A0A00",
          ayahStop: "#8B5E3C",
          bismillah: "#5C3317",
          suraHeaderBg: "#EDE0C4",
          suraHeaderBorder: "#8B5E3C",
          suraHeaderText: "#5C3317",
          barBg: "#EDE0C4",
          barBorder: "#C4A882",
          barText: "#1A0A00",
          barIcon: "#5C3317",
          barIconAlt: "#8B5E3C",
        };
      case "night":
        return {
          screenBg: "#03040eff",
          text: "#E8D5A3",
          ayahStop: "#D4AF37",
          bismillah: "#FFD700",
          suraHeaderBg: "#06081dff",
          suraHeaderBorder: "#D4AF37",
          suraHeaderText: "#D4AF37",
          barBg: "#0b0f22ff",
          barBorder: "#21242eff",
          barText: "#E8D5A3",
          barIcon: "#D4AF37",
          barIconAlt: "#D4AF37",
        };
      case "ocean":
        return {
          screenBg: "#0A1628",
          text: "#C9E8FF",
          ayahStop: "#4FC3F7",
          bismillah: "#81D4FA",
          suraHeaderBg: "#122040",
          suraHeaderBorder: "#4FC3F7",
          suraHeaderText: "#81D4FA",
          barBg: "#0D1B2E",
          barBorder: "#1E3A5F",
          barText: "#C9E8FF",
          barIcon: "#4FC3F7",
          barIconAlt: "#4FC3F7",
        };
      default:
        return {
          screenBg: theme.ui.level1,
          text: theme.text.level1,
          ayahStop: theme.warning,
          bismillah: theme.accent,
          suraHeaderBg: `${theme.ui.level3}80`,
          suraHeaderBorder: theme.accent,
          suraHeaderText: theme.accent,
          barBg: theme.ui.level2,
          barBorder: theme.ui.level3,
          barText: theme.text.level1,
          barIcon: theme.text.level1,
          barIconAlt: theme.success,
        };
    }
  })();

  const getArabicNumber = (number: string | number) => {
    const arabicNumbers = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
    return String(number)
      .split("")
      .map((n) => arabicNumbers[Number(n)])
      .join("");
  };

  const onViewableItemsChanged = useCallback(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      setCurrentPage(viewableItems[0].item.page_index);
    }
  }, []);

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
  }).current;

  const getLocalizedSuraName = (arabicNameKey: string) => {
    const suraInfo = quranInfo.sura.find((s) => s.arabicName === arabicNameKey);
    if (!suraInfo) return arabicNameKey;
    if (settings.language === "en") return `${suraInfo.englishName} Surah`;
    if (settings.language === "ar") return `سورة ${suraInfo.arabicName}`;
    return `${suraInfo.turkishName} Suresi`;
  };

  const handleSaveBookmark = async () => {
    try {
      await AsyncStorage.setItem("mushaf_saved_page", currentPage.toString());
      Alert.alert(
        "Yer İmi Eklendi",
        `${currentPage}. Sayfa başarıyla kaydedildi.`,
      );
      loadSavedPage();
    } catch {
      Alert.alert("Hata", "Sayfa kaydedilirken bir sorun oluştu.");
    }
  };

  const handleGoToBookmark = async () => {
    try {
      const saved = await AsyncStorage.getItem("mushaf_saved_page");
      if (saved) {
        flatListRef.current?.scrollToIndex({
          index: parseInt(saved, 10) - 1,
          animated: true,
        });
      } else {
        Alert.alert("Bilgi", "Henüz kaydedilmiş bir sayfa bulunmuyor.");
      }
    } catch (e) {
      console.error("Sayfaya gidilemedi:", e);
    }
  };

  const handleJumpToPage = () => {
    const target = parseInt(jumpPageInput);
    if (isNaN(target) || target < 1 || target > 604) {
      Alert.alert("Hata", "Lütfen 1 ile 604 arasında bir sayfa girin.");
      return;
    }
    flatListRef.current?.scrollToIndex({ index: target - 1, animated: false });
    setIsJumpModalVisible(false);
    setJumpPageInput("");
  };

  const renderPage = ({ item: pageData }: { item: any }) => (
    <View
      style={{ width: SCREEN_WIDTH, paddingHorizontal: 10, paddingVertical: 5 }}
    >
      <View style={[styles.pageContainer, { backgroundColor: mc.screenBg }]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
        >
          {Object.entries(pageData.verses_by_sura).map(
            ([suraName, verses]: [string, any]) => (
              <View key={suraName} style={{ marginBottom: 15 }}>
                <View
                  style={[
                    styles.surahHeaderContainer,
                    { backgroundColor: mc.screenBg },
                  ]}
                >
                  <View
                    style={[
                      styles.surahHeader,
                      {
                        backgroundColor: mc.suraHeaderBg,
                        borderColor: mc.suraHeaderBorder,
                      },
                    ]}
                  >
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.surahHeaderText,
                        { color: mc.suraHeaderText },
                      ]}
                    >
                      {getLocalizedSuraName(suraName)}
                    </Text>
                  </View>
                </View>

                <Text
                  allowFontScaling={false}
                  style={[
                    styles.mushafContainer,
                    { lineHeight: fontSize * 2.5 },
                  ]}
                >
                  {verses.map((ayah: any) => {
                    if (ayah.index === 0) {
                      return (
                        <Text
                          allowFontScaling={false}
                          key={`bismillah-${suraName}`}
                          style={[
                            styles.bismillahText,
                            { fontSize: fontSize * 0.8, color: mc.bismillah },
                          ]}
                        >
                          {ayah.text}
                          {"\n"}
                        </Text>
                      );
                    }
                    return (
                      <Text
                        allowFontScaling={false}
                        key={`${suraName}-${ayah.index}`}
                      >
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.arabicText,
                            { fontSize, color: mc.text },
                          ]}
                        >
                          {ayah.text}
                        </Text>
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.ayahStop,
                            { fontSize: fontSize * 0.75, color: mc.ayahStop },
                          ]}
                        >
                          {" "}
                          ﴿{getArabicNumber(ayah.index)}﴾{" "}
                        </Text>
                      </Text>
                    );
                  })}
                </Text>
              </View>
            ),
          )}
        </ScrollView>
      </View>
    </View>
  );

  if (!isLoaded) {
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: theme.ui.level1,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator size="large" color={theme.accent} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: mc.screenBg }}>
      {/* HEADER */}
      <View
        style={[
          styles.header,
          { backgroundColor: mc.barBg, borderBottomColor: mc.barBorder },
        ]}
      >
        <TouchableOpacity onPress={router.back}>
          <IconSymbol
            family="MaterialCommunityIcons"
            name="keyboard-backspace"
            size={28}
            color={mc.barText}
          />
        </TouchableOpacity>

        <View style={{ alignItems: "center" }}>
          <Text
            allowFontScaling={false}
            style={[styles.headerTitle, { color: mc.bismillah }]}
          >
            {settings.language === "en"
              ? "Holy Quran"
              : settings.language === "ar"
                ? "القرآن الكريم"
                : "Kur'an-ı Kerim"}
          </Text>
          <Text
            allowFontScaling={false}
            style={[styles.headerSubtitle, { color: mc.barText }]}
          >
            {settings.language === "en"
              ? "Page"
              : settings.language === "ar"
                ? "صفحة"
                : "Sayfa"}{" "}
            {currentPage} / 604
          </Text>
        </View>

        <IconSymbol
          name="book-open-page-variant"
          family="MaterialCommunityIcons"
          size={24}
          color={mc.bismillah}
        />
      </View>

      {/* ALT KONTROL ÇUBUĞU */}
      <View
        style={[
          styles.bottomBar,
          { backgroundColor: mc.barBg, borderColor: mc.barBorder },
        ]}
      >
        {/* Font küçült */}
        <TouchableOpacity
          style={[styles.bottomBtn, { backgroundColor: mc.suraHeaderBg }]}
          onPress={() => setFontSize((f) => Math.max(16, f - 2))}
        >
          <IconSymbol
            family="MaterialCommunityIcons"
            name="format-font-size-decrease"
            size={22}
            color={mc.barText}
          />
        </TouchableOpacity>

        <Text
          allowFontScaling={false}
          style={{ color: mc.barText, fontSize: 20, fontWeight: "400" }}
        >
          {fontSize}
        </Text>

        {/* Font büyüt */}
        <TouchableOpacity
          style={[styles.bottomBtn, { backgroundColor: mc.suraHeaderBg }]}
          onPress={() => setFontSize((f) => Math.min(48, f + 2))}
        >
          <IconSymbol
            family="MaterialCommunityIcons"
            name="format-font-size-increase"
            size={22}
            color={mc.barText}
          />
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: mc.barBorder }]} />

        {/* Yer imi kaydet */}
        <TouchableOpacity
          style={[styles.bottomBtn, { backgroundColor: mc.suraHeaderBg }]}
          onPress={handleSaveBookmark}
        >
          <IconSymbol
            family="Ionicons"
            name="bookmark-outline"
            size={22}
            color={mc.barIconAlt}
          />
        </TouchableOpacity>

        <Text
          allowFontScaling={false}
          style={{ color: mc.barText, fontSize: 20, fontWeight: "400" }}
        >
          {savedPage !== null ? savedPage : "—"}
        </Text>

        {/* Yer imine git */}
        <TouchableOpacity
          style={[styles.bottomBtn, { backgroundColor: mc.suraHeaderBg }]}
          onPress={handleGoToBookmark}
        >
          <IconSymbol
            family="Ionicons"
            name={
              savedPage !== null
                ? savedPage - currentPage > 0
                  ? "arrow-undo"
                  : savedPage - currentPage < 0
                    ? "arrow-redo"
                    : "bookmarks"
                : "bookmarks-outline"
            }
            size={22}
            color={mc.barIconAlt}
          />
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: mc.barBorder }]} />

        {/* Sayfaya git */}
        <TouchableOpacity
          style={[styles.bottomBtn, { backgroundColor: mc.suraHeaderBg }]}
          onPress={() => setIsJumpModalVisible(true)}
        >
          <IconSymbol
            family="Ionicons"
            name="search"
            size={22}
            color={mc.ayahStop}
          />
        </TouchableOpacity>

        {/* Tema seçici */}
        <TouchableOpacity
          style={[styles.bottomBtn, { backgroundColor: mc.suraHeaderBg }]}
          onPress={() => setIsThemeModalVisible(true)}
        >
          <IconSymbol
            family="Ionicons"
            name="color-palette-outline"
            size={22}
            color={mc.bismillah}
          />
        </TouchableOpacity>
      </View>

      {/* MUSHAF SAYFALARI */}
      <FlatList
        ref={flatListRef}
        data={quranPages}
        keyExtractor={(item) => item.page_index.toString()}
        renderItem={renderPage}
        horizontal
        pagingEnabled
        inverted
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        initialScrollIndex={currentPage - 1}
        initialNumToRender={2}
        maxToRenderPerBatch={3}
        windowSize={5}
        getItemLayout={(_data, index) => ({
          length: SCREEN_WIDTH,
          offset: SCREEN_WIDTH * index,
          index,
        })}
      />

      {/* SAYFAYA GİT MODALI */}
      <Modal visible={isJumpModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContent,
              { backgroundColor: mc.barBg, borderColor: mc.barBorder },
            ]}
          >
            <Text
              allowFontScaling={false}
              style={[styles.modalTitle, { color: mc.barText }]}
            >
              Sayfaya Git
            </Text>
            <TextInput
              allowFontScaling={false}
              style={[
                styles.modalInput,
                {
                  backgroundColor: mc.suraHeaderBg,
                  color: mc.barText,
                  borderColor: mc.bismillah,
                },
              ]}
              keyboardType="number-pad"
              placeholder="1 ile 604 arası..."
              placeholderTextColor={mc.suraHeaderText}
              value={jumpPageInput}
              onChangeText={setJumpPageInput}
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[
                  styles.modalBtnCancel,
                  {
                    backgroundColor: `${theme.error}20`,
                    borderColor: theme.error,
                  },
                ]}
                onPress={() => setIsJumpModalVisible(false)}
              >
                <Text
                  allowFontScaling={false}
                  style={{ color: theme.error, fontWeight: "bold" }}
                >
                  İptal
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalBtnGo,
                  { backgroundColor: mc.suraHeaderBorder },
                ]}
                onPress={handleJumpToPage}
              >
                <Text
                  allowFontScaling={false}
                  style={{
                    color: mushafTheme === "default" ? "#fff" : mc.screenBg,
                    fontWeight: "bold",
                  }}
                >
                  Git
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* TEMA SEÇİCİ MODALI */}
      <Modal visible={isThemeModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={[
              {
                position: "absolute",
                top: 0,
                bottom: 0,
                right: 0,
                left: 0,
              },
            ]}
            onPress={() => setIsThemeModalVisible(false)}
          />

          <View
            style={[
              styles.modalContent,
              { backgroundColor: mc.barBg, borderColor: mc.barBorder },
            ]}
          >
            <Text
              allowFontScaling={false}
              style={[styles.modalTitle, { color: mc.barText }]}
            >
              Okuma Teması
            </Text>

            <View style={{ width: "100%", gap: 10 }}>
              {THEME_OPTIONS.map((opt) => {
                const isSelected = mushafTheme === opt.key;
                const previewBg =
                  opt.key === "default" ? theme.ui.level2 : opt.bg;
                const previewText =
                  opt.key === "default" ? theme.text.level1 : opt.textColor;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => handleSelectTheme(opt.key)}
                    activeOpacity={0.8}
                    style={[
                      styles.themeOption,
                      {
                        backgroundColor: previewBg,
                        borderColor: isSelected ? mc.bismillah : mc.barBorder,
                        borderWidth: isSelected ? 2 : 1,
                      },
                    ]}
                  >
                    {/* Renk önizleme */}
                    <View style={{ flex: 1 }}>
                      <Text
                        allowFontScaling={false}
                        style={{
                          color: previewText,
                          fontWeight: "700",
                          fontSize: 14,
                        }}
                      >
                        {opt.label}
                      </Text>
                      <Text
                        allowFontScaling={false}
                        style={{
                          color: previewText,
                          fontSize: 12,
                          opacity: 0.7,
                          marginTop: 2,
                        }}
                      >
                        {opt.key === "default" && "Uygulama renkleri"}
                        {opt.key === "cream" && "Krem zemin · koyu metin"}
                        {opt.key === "night" && "Koyu zemin · altın yazı"}
                        {opt.key === "ocean" && "Gece mavisi · buz mavi yazı"}
                      </Text>
                    </View>
                    {/* Seçili göstergesi */}
                    {isSelected && (
                      <IconSymbol
                        family="Ionicons"
                        name="checkmark-circle"
                        size={22}
                        color={
                          opt.key === "default" ? theme.accent : opt.textColor
                        }
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default FullMushaf;

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 5,
    marginBottom: 5,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 22, fontWeight: "bold" },
  headerSubtitle: { fontSize: 14 },

  pageContainer: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 15,
  },
  mushafContainer: {
    textAlign: "justify",
    writingDirection: "rtl",
  },
  arabicText: {
    fontWeight: "bold",
    lineHeight: 50,
  },
  ayahStop: { fontWeight: "bold" },
  surahHeaderContainer: {
    width: "100%",
    alignItems: "center",
    marginBottom: 0,
    marginTop: 0,
  },
  surahHeader: {
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: 15,
    alignItems: "center",
    borderWidth: 1,
  },
  surahHeaderText: { fontSize: 16, fontWeight: "bold" },
  bismillahText: {
    fontWeight: "bold",
    textAlign: "center",
    width: "100%",
  },

  bottomBar: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    marginHorizontal: 10,
    borderRadius: 15,
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 5,
  },
  bottomBtn: { padding: 5, borderRadius: 12 },
  divider: { width: 1, height: 30 },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "85%",
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
  },
  modalTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 15 },
  modalInput: {
    width: "100%",
    fontSize: 20,
    textAlign: "center",
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: "row",
    gap: 15,
    width: "100%",
    justifyContent: "space-between",
  },
  modalBtnCancel: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
  },
  modalBtnGo: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    borderRadius: 10,
  },

  // Tema seçici
  themeOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 10,
  },
});
