import IconSymbol from "@/components/IconSymbol";
import { TilavetSajdahModal } from "@/components/TilavetSajdahGuide";
import { useQuran } from "@/context/QuranContext";
import { useQuranAudioPlayer } from "@/context/QuranAudioPlayerContext";
import { useSettings } from "@/context/SettingsContext";
import { useTheme } from "@/hooks/useTheme";
import quranPages from "@/json/quran/core/QuranByPages.json";
import quranInfo from "@/json/quran/core/QuranInfo.json";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useLocalSearchParams } from "expo-router";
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

const SAJDAH_AYAHS = [
  "7-206",
  "13-15",
  "16-50",
  "17-109",
  "19-58",
  "22-18",
  "25-60",
  "27-26",
  "32-15",
  "38-24",
  "41-38",
  "53-62",
  "84-21",
  "96-19",
];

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

const THEME_OPTIONS: {
  key: MushafThemeKey;
  label: string;
  bg: string;
  textColor: string;
}[] = [
  { key: "default", label: "Varsayılan", bg: "", textColor: "" },
  { key: "cream", label: "Krem", bg: "#FFF8E7", textColor: "#1A0A00" },
  { key: "night", label: "Gece", bg: "#03040eff", textColor: "#D4AF37" },
  { key: "ocean", label: "Okyanus", bg: "#0A1628", textColor: "#81D4FA" },
];

const normalizeSearchText = (text: string) =>
  text
    .toLocaleLowerCase("tr-TR")
    .replace(/[’‘'`´]/g, "")
    .replace(/â/g, "a")
    .replace(/î/g, "i")
    .replace(/û/g, "u")
    .replace(/ı/g, "i")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const findMushafPageForAyah = (suraIndex: number, ayahIndex = 1) => {
  const suraInfo = quranInfo.sura.find((s) => Number(s.index) === suraIndex);
  if (!suraInfo) return null;

  if (ayahIndex < 1 || ayahIndex > Number(suraInfo.verseCount)) return null;

  const page = (quranPages as any[]).find((pageItem) => {
    const verses = pageItem.verses_by_sura?.[suraInfo.arabicName];
    if (!Array.isArray(verses)) return false;
    return verses.some((ayah) => Number(ayah.index) === ayahIndex);
  });

  return page ? Number(page.page_index) : null;
};

const findSuraBySearchText = (rawQuery: string) => {
  const query = normalizeSearchText(rawQuery)
    .replace(/\b(suresi|sure|surah|ayet|ayeti|ayah)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!query) return null;

  // Kelime bütünü aranır ve en uzun eşleşme kazanır; aksi hâlde "Kâfirûn"
  // yazınca önce Kâf suresi bulunuyordu.
  let best: { sura: (typeof quranInfo.sura)[number]; length: number } | null = null;
  for (const sura of quranInfo.sura) {
    for (const name of [sura.turkishName, sura.englishName, sura.meaning]) {
      const alias = normalizeSearchText(String(name ?? ""));
      if (!alias || alias.length <= (best?.length ?? 0)) continue;
      if (` ${query} `.includes(` ${alias} `)) best = { sura, length: alias.length };
    }
  }
  if (best) return best.sura;

  // Tam ad yazılmadıysa ("baka") başlangıcı uyan ilk sure
  const prefix = query.replace(/\d+/g, "").trim();
  if (prefix.length < 3) return null;
  return (
    quranInfo.sura.find((sura) =>
      normalizeSearchText(sura.turkishName).startsWith(prefix),
    ) ?? null
  );
};

// ─── FullMushaf ──────────────────────────────────────────
const FullMushaf = () => {
  const { savedPage, isLoaded, setCurrentPage, currentPage, loadSavedPage } =
    useQuran();
  const { settingsState: settings } = useSettings();
  const { currentTrack, playAyah } = useQuranAudioPlayer();
  const { targetPage } = useLocalSearchParams<{ targetPage?: string }>();
  const theme = useTheme();

  const flatListRef = useRef<FlatList>(null);

  const [fontSize, setFontSize] = useState<number>(24);
  const [isJumpModalVisible, setIsJumpModalVisible] = useState(false);
  const [jumpPageInput, setJumpPageInput] = useState("");
  const [isThemeModalVisible, setIsThemeModalVisible] = useState(false);
  const [mushafTheme, setMushafTheme] = useState<MushafThemeKey>("default");
  const [sajdahGuideVisible, setSajdahGuideVisible] = useState(false);

  // Kayıtlı tema yükle
  useEffect(() => {
    AsyncStorage.getItem(MUSHAF_THEME_KEY).then((saved) => {
      if (saved) setMushafTheme(saved as MushafThemeKey);
    });
  }, []);

  useEffect(() => {
    const page = Number(targetPage);
    if (!isLoaded || !page || page < 1 || page > 604) return;

    setTimeout(() => {
      flatListRef.current?.scrollToIndex({
        index: page - 1,
        animated: false,
      });
    }, 150);
  }, [isLoaded, targetPage]);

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
  }, [setCurrentPage]);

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

  const getSuraInfoByArabicName = (arabicNameKey: string) =>
    quranInfo.sura.find((s) => s.arabicName === arabicNameKey);

  const handlePlayMushafAyah = (
    suraIndex: number,
    ayahIndex: number,
    pageIndex: number,
  ) => {
    playAyah({
      suraIndex,
      ayahIndex,
      continuous: true,
      origin: {
        screen: "mushaf",
        pageIndex,
      },
    });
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

  const goToMushafPage = (page: number) => {
    flatListRef.current?.scrollToIndex({ index: page - 1, animated: false });
    setIsJumpModalVisible(false);
    setJumpPageInput("");
  };

  const handleJumpSearch = () => {
    const rawQuery = jumpPageInput.trim();
    const normalizedQuery = normalizeSearchText(rawQuery);

    if (!normalizedQuery) {
      Alert.alert("Hata", "Lütfen sayfa, sure adı veya sure-ayet girin.");
      return;
    }

    if (/^\d+$/.test(normalizedQuery)) {
      const target = Number(normalizedQuery);
      if (target >= 1 && target <= 604) {
        goToMushafPage(target);
        return;
      }
      Alert.alert("Hata", "Sayfa numarası 1 ile 604 arasında olmalı.");
      return;
    }

    const rawCodeQuery = rawQuery.toLocaleLowerCase("tr-TR");
    const numericAyahRef =
      rawCodeQuery.match(/\b(\d{1,3})\s*[-:/.]\s*(\d{1,3})\b/) ??
      normalizedQuery.match(/\b(\d{1,3})\s*sure\s*(\d{1,3})\s*ayet\b/) ??
      normalizedQuery.match(/\bsure\s*(\d{1,3})\s*ayet\s*(\d{1,3})\b/) ??
      normalizedQuery.match(/\bayet\s*(\d{1,3})\s*sure\s*(\d{1,3})\b/);

    if (numericAyahRef) {
      const isAyahFirst = numericAyahRef[0].startsWith("ayet");
      const suraIndex = Number(isAyahFirst ? numericAyahRef[2] : numericAyahRef[1]);
      const ayahIndex = Number(isAyahFirst ? numericAyahRef[1] : numericAyahRef[2]);
      const page = findMushafPageForAyah(suraIndex, ayahIndex);
      if (page) {
        goToMushafPage(page);
        return;
      }
    }

    const suraMatch = findSuraBySearchText(rawQuery);
    if (suraMatch) {
      const numbers = normalizedQuery.match(/\d+/g);
      const ayahIndex = numbers?.length ? Number(numbers[numbers.length - 1]) : 1;
      const page = findMushafPageForAyah(Number(suraMatch.index), ayahIndex);
      if (page) {
        goToMushafPage(page);
        return;
      }
    }

    Alert.alert(
      "Sonuç bulunamadı",
      "Örnek: 45, Fatiha, Fatiha 7. ayet, 1-7, 2:255",
    );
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
            ([suraName, verses]: [string, any]) => {
              const suraInfo = getSuraInfoByArabicName(suraName);
              const suraIndex = suraInfo?.index;
              const renderSajdahMarker = (ayah: any) => (
                <View
                  key={`sajdah-${suraName}-${ayah.index}`}
                  style={styles.sajdahMarkerRow}
                >
                  <View
                    style={[
                      styles.sajdahMarkerBadge,
                      { backgroundColor: theme.warning + "24" },
                    ]}
                  >
                    <IconSymbol
                      family="MaterialCommunityIcons"
                      name="hands-pray"
                      size={15}
                      color={theme.warning}
                    />
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.sajdahMarkerText,
                        { color: theme.warning },
                      ]}
                    >
                      {getArabicNumber(ayah.index)}. Tilavet Secdesi
                    </Text>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.82}
                    onPress={() => setSajdahGuideVisible(true)}
                    style={[
                      styles.sajdahGuideChip,
                      {
                        backgroundColor: theme.accent + "18",
                        borderColor: theme.accent + "55",
                      },
                    ]}
                  >
                    <IconSymbol
                      family="MaterialCommunityIcons"
                      name="mosque"
                      size={14}
                      color={theme.accent}
                    />
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.sajdahGuideChipText,
                        { color: theme.accent },
                      ]}
                    >
                      İbadet
                    </Text>
                  </TouchableOpacity>
                </View>
              );

              const renderMushafBlocks = () => {
                const blocks: React.ReactNode[] = [];
                let textNodes: React.ReactNode[] = [];

                const flushTextBlock = (key: string) => {
                  if (!textNodes.length) return;
                  blocks.push(
                    <Text
                      allowFontScaling={false}
                      key={key}
                      style={[
                        styles.mushafContainer,
                        { lineHeight: fontSize * 2.5 },
                      ]}
                    >
                      {textNodes}
                    </Text>,
                  );
                  textNodes = [];
                };

                verses.forEach((ayah: any) => {
                  if (ayah.index === 0) {
                    textNodes.push(
                      <Text
                        allowFontScaling={false}
                        key={`bismillah-${suraName}`}
                        style={[
                          styles.bismillahText,
                          {
                            fontSize: fontSize * 0.8,
                            color: mc.bismillah,
                          },
                        ]}
                      >
                        {ayah.text}
                        {"\n"}
                      </Text>,
                    );
                    return;
                  }

                  const isCurrentAyah =
                    currentTrack?.source === "recitation" &&
                    currentTrack.suraIndex === suraIndex &&
                    currentTrack.ayahIndex === Number(ayah.index);
                  const isSajdah = SAJDAH_AYAHS.includes(
                    `${suraIndex}-${Number(ayah.index)}`,
                  );

                  textNodes.push(
                    <Text
                      allowFontScaling={false}
                      key={`${suraName}-${ayah.index}`}
                      onPress={() => {
                        if (!suraIndex) return;
                        handlePlayMushafAyah(
                          suraIndex,
                          Number(ayah.index),
                          pageData.page_index,
                        );
                      }}
                    >
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.arabicText,
                          {
                            fontSize,
                            color: isCurrentAyah ? mc.ayahStop : mc.text,
                          },
                        ]}
                      >
                        {ayah.text}
                      </Text>
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.ayahStop,
                          {
                            fontSize: fontSize * 0.75,
                            color: mc.ayahStop,
                          },
                        ]}
                      >
                        {" "}
                        ﴿{getArabicNumber(ayah.index)}﴾{" "}
                      </Text>
                    </Text>,
                  );

                  if (isSajdah) {
                    flushTextBlock(`mushaf-text-to-sajdah-${suraName}-${ayah.index}`);
                    blocks.push(renderSajdahMarker(ayah));
                  }
                });

                flushTextBlock(`mushaf-text-rest-${suraName}`);
                return blocks;
              };

              return (
                <View key={suraName} style={{ marginBottom: 15 }}>
                  <View
                    style={[
                      styles.surahHeaderContainer,
                      { backgroundColor: mc.screenBg },
                    ]}
                  >
                    <TouchableOpacity
                      activeOpacity={0.75}
                      disabled={!suraIndex}
                      onPress={() => {
                        if (!suraIndex) return;
                        handlePlayMushafAyah(suraIndex, 1, pageData.page_index);
                      }}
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
                    </TouchableOpacity>
                  </View>

                  {renderMushafBlocks()}
                </View>
              );
            },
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
              {"Mushaf'ta Ara"}
            </Text>
            <Text
              allowFontScaling={false}
              style={[styles.modalHint, { color: mc.suraHeaderText }]}
            >
              Sayfa, sure adı veya sure-ayet kodu yazın.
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
              keyboardType="default"
              returnKeyType="search"
              onSubmitEditing={handleJumpSearch}
              placeholder="45, Fatiha, Fatiha 7. ayet, 1-7"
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
                onPress={handleJumpSearch}
              >
                <Text
                  allowFontScaling={false}
                  style={{
                    color: mushafTheme === "default" ? "#fff" : mc.screenBg,
                    fontWeight: "bold",
                  }}
                >
                  Ara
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
      <TilavetSajdahModal
        visible={sajdahGuideVisible}
        onClose={() => setSajdahGuideVisible(false)}
      />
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
  sajdahMarkerRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  sajdahMarkerBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  sajdahMarkerText: {
    fontSize: 12,
    fontWeight: "800",
  },
  sajdahGuideChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  sajdahGuideChipText: {
    fontSize: 12,
    fontWeight: "800",
  },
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
  modalTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 6 },
  modalHint: {
    width: "100%",
    textAlign: "center",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 14,
  },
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
