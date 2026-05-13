import AsyncStorage from "@react-native-async-storage/async-storage";
import IconSymbol from "@/components/IconSymbol";
import { useQuran } from "@/context/QuranContext";
import { useUserContent } from "@/context/UserContentContext";
import quran from "@/json/Quran.json";
import quranInfo from "@/json/QuranInfo.json";
import { useTheme } from "@/hooks/useTheme";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface AyahItem {
  index: string;
  text: string;
  bismillah?: string;
  translation?: string | null;
  transliteration?: string | null;
}

// Kur'an-ı Kerim'deki 14 Tilavet Secdesi Ayeti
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

const Sura = () => {
  const { index, targetAyah } = useLocalSearchParams<{ index: string; targetAyah?: string }>();
  const [ayahs, setAyahs] = useState<AyahItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const theme = useTheme();

  const flatListRef = useRef<FlatList>(null);

  // YENİ: toggleAyahMemorized eklendi
  const { favorites, setFavorites } = useUserContent();
  const { quranState, setMemorizeBookmark, toggleAyahMemorized } = useQuran();

  const [selectedLang, setSelectedLang] = useState("tr.diyanet");
  const [selectedLangTransliteration, setSelectedLangTransliteration] =
    useState("tr.transliteration");

  const suraList = quran?.sura || [];
  const suraName = quranInfo?.sura[Number(index) - 1]?.turkishName || "";
  const localSuraItem = suraList.find(
    (s) => s.index.toString() === index?.toString(),
  );

  useEffect(() => {
    const fetchTranslation = async () => {
      if (!localSuraItem) return;

      const cacheKey = `quran_cache_${index}_${selectedLang}_${selectedLangTransliteration}`;

      // 1. Cache kontrolü — varsa direkt kullan, API'ye gitme
      try {
        const cached = await AsyncStorage.getItem(cacheKey);
        if (cached) {
          setAyahs(JSON.parse(cached));
          setLoading(false);
          return;
        }
      } catch (_) {}

      // 2. Cache yok → API'den çek
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      try {
        const [mealRes, okunusRes] = await Promise.all([
          fetch(`https://api.alquran.cloud/v1/surah/${index}/${selectedLang}`, {
            signal: controller.signal,
          }),
          fetch(
            `https://api.alquran.cloud/v1/surah/${index}/${selectedLangTransliteration}`,
            { signal: controller.signal },
          ),
        ]);

        clearTimeout(timeoutId);

        if (!mealRes.ok || !okunusRes.ok) throw new Error("API Hatası");

        const mealData = await mealRes.json();
        const okunusData = await okunusRes.json();

        const translations = mealData.data.ayahs;
        const transliterations = okunusData.data.ayahs;

        const combinedAyahs = localSuraItem.aya.map((aya, i) => ({
          ...aya,
          translation: translations[i]?.text || null,
          transliteration: transliterations[i]?.text || null,
        }));

        setAyahs(combinedAyahs);

        // 3. Başarılı çekim → cache'e yaz (hata olursa sessizce geç)
        AsyncStorage.setItem(cacheKey, JSON.stringify(combinedAyahs)).catch(() => {});
      } catch (error) {
        console.warn(
          "Timeout veya Hata! Yerel veriye dönülüyor:",
          error instanceof Error ? error.message : String(error),
        );
        setAyahs(localSuraItem.aya);
      } finally {
        setLoading(false);
      }
    };

    fetchTranslation();
  }, [index, selectedLang]);

  useEffect(() => {
    if (!loading && targetAyah && ayahs.length > 0) {
      const targetIndex = ayahs.findIndex(
        (a) => String(a.index) === String(targetAyah),
      );
      if (targetIndex !== -1) {
        setTimeout(() => {
          flatListRef.current?.scrollToIndex({
            index: targetIndex,
            animated: true,
            viewPosition: 0.2,
          });
        }, 500);
      }
    }
  }, [loading, targetAyah, ayahs]);

  const filteredAyahs = ayahs.filter((item) => {
    if (!searchQuery) return true;

    const isMultiNumberSearch = /^[0-9\-\s]+$/.test(searchQuery);

    if (isMultiNumberSearch) {
      const targetNumbers = [
        ...new Set(
          searchQuery
            .split("-")
            .map((n) => n.trim())
            .filter((n) => n !== ""),
        ),
      ];
      return targetNumbers.includes(item?.index.toString());
    }

    const query = searchQuery.toLowerCase();
    const matchIndex = item?.index.toString().includes(query);
    const matchTranslation =
      item?.translation?.toLowerCase().includes(query) || false;

    return matchIndex || matchTranslation;
  });

  const handleToggleFavorite = (ayahItem: AyahItem) => {
    const suraIndexStr = String(index);

    setFavorites((prevFavorites) => {
      const existingGroupIndex = prevFavorites.findIndex(
        (f) =>
          f.item_type === "ayah_group" && String(f.item_id) === suraIndexStr,
      );

      let newFavorites = [...prevFavorites];

      if (existingGroupIndex >= 0) {
        let currentGroup = { ...newFavorites[existingGroupIndex] };
        let currentAyahs = [...currentGroup.content];

        const ayahExistsIndex = currentAyahs.findIndex(
          (a) => String(a.ayahIndex) === String(ayahItem.index),
        );

        if (ayahExistsIndex >= 0) {
          currentAyahs.splice(ayahExistsIndex, 1);
          if (currentAyahs.length === 0) {
            newFavorites.splice(existingGroupIndex, 1);
          } else {
            currentGroup.content = currentAyahs;
            newFavorites[existingGroupIndex] = currentGroup;
          }
        } else {
          currentAyahs.push({
            suraIndex: suraIndexStr,
            ayahIndex: ayahItem.index.toString(),
            arabicText: ayahItem.text,
            translation: ayahItem.translation,
            transliteration: ayahItem.transliteration,
          });
          currentGroup.content = currentAyahs;
          newFavorites[existingGroupIndex] = currentGroup;
        }
      } else {
        newFavorites.push({
          id: "temp-" + Date.now(),
          item_type: "ayah_group",
          item_id: suraIndexStr,
          content: [
            {
              suraIndex: suraIndexStr,
              ayahIndex: ayahItem.index.toString(),
              arabicText: ayahItem.text,
              translation: ayahItem.translation,
              transliteration: ayahItem.transliteration,
            },
          ],
        });
      }

      return newFavorites;
    });
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.ui.level1 }]}>
        <ActivityIndicator size="large" color={theme.accent} />
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      <FlatList
        ref={flatListRef}
        onScrollToIndexFailed={(info) => {
          const approximateOffset =
            (info.averageItemLength || 150) * info.index;
          flatListRef.current?.scrollToOffset({
            offset: approximateOffset,
            animated: false,
          });
          setTimeout(() => {
            flatListRef.current?.scrollToIndex({
              index: info.index,
              animated: true,
              viewPosition: 0.2,
            });
          }, 200);
        }}
        data={filteredAyahs}
        keyExtractor={(item) => item.index.toString()}
        ListHeaderComponent={
          <View style={{ padding: 16 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <TouchableOpacity onPress={router.back}>
                <IconSymbol
                  family="MaterialCommunityIcons"
                  name="keyboard-backspace"
                  size={28}
                  color={theme.text.level2}
                />
              </TouchableOpacity>
              <Text
                allowFontScaling={false}
                style={{
                  fontSize: 24,
                  fontWeight: "bold",
                  color: theme.text.level1,
                  textAlign: "center",
                }}
              >
                {suraName}
              </Text>
              <IconSymbol
                name="book-open"
                family="MaterialCommunityIcons"
                size={20}
                color={theme.text.level3}
              />
            </View>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "flex-start",
                gap: 5,
                backgroundColor: theme.ui.level2,
                paddingHorizontal: 10,
                borderRadius: 25,
                width: "100%",
                marginTop: 15,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
                elevation: 5,
              }}
            >
              <IconSymbol
                family="Ionicons"
                name="search-outline"
                size={18}
                color={theme.text.level2}
              />
              <TextInput
                allowFontScaling={false}
                placeholder="Ayet numaraları (- ile çoklu arama) ile veya kelime ile ara..."
                placeholderTextColor={theme.text.level4}
                value={searchQuery}
                onChangeText={(text) => setSearchQuery(text)}
                style={{
                  color: theme.text.level1,
                  fontSize: 14,
                  fontWeight: "bold",
                  width: "95%",
                  paddingVertical: 8,
                  paddingLeft: 5,
                }}
              />
            </View>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "center",
                alignItems: "center",
                padding: 15,
                borderBottomWidth: 1,
                borderBottomColor: theme.ui.level3,
                borderStyle: "dashed",
              }}
            >
              <Text allowFontScaling={false} style={[styles.bismillahText, { color: theme.accent }]}>
                {localSuraItem?.aya[0]?.bismillah}
              </Text>
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const isFav = favorites.some(
            (fav) =>
              fav.item_type === "ayah_group" &&
              String(fav.item_id) === String(index) &&
              fav.content.some(
                (a: any) => String(a.ayahIndex) === String(item.index),
              ),
          );

          const isBookmarked =
            quranState.lastMemorizeBookmark?.suraIndex === Number(index) &&
            String(quranState.lastMemorizeBookmark?.ayahIndex) ===
              String(item.index);

          // YENİ: Bu ayet ezberlendi olarak işaretlendi mi?
          const isAyahMemorized = quranState.memorizedAyahs?.[
            Number(index)
          ]?.includes(Number(item.index));

          const isSajdah = SAJDAH_AYAHS.includes(`${index}-${item.index}`);

          return (
            <View style={[styles.suraItem, { borderBottomColor: theme.ui.level3 }]}>
              <View style={styles.textContainer}>
                {isSajdah && (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      backgroundColor: `${theme.warning}33`,
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 12,
                      alignSelf: "flex-end",
                      marginBottom: 10,
                    }}
                  >
                    <IconSymbol
                      family="MaterialCommunityIcons"
                      name="hands-pray"
                      size={16}
                      color={theme.warning}
                    />
                    <Text
                      allowFontScaling={false}
                      style={{
                        color: theme.warning,
                        fontSize: 12,
                        fontWeight: "bold",
                        marginLeft: 6,
                      }}
                    >
                      Tilavet Secdesi
                    </Text>
                  </View>
                )}

                <View
                  style={{
                    flex: 1,
                    flexDirection: "row",
                    justifyContent: "space-between",
                    paddingHorizontal: 10,
                    gap: 10,
                  }}
                >
                  <View style={[styles.indexCircle, { backgroundColor: theme.ui.level2 }]}>
                    <Text allowFontScaling={false} style={[styles.suraIndex, { color: theme.text.level1 }]}>
                      {item.index}
                    </Text>

                    {/* YENİ: AYET EZBERLENDİ BUTONU */}
                    <TouchableOpacity
                      onPress={() =>
                        toggleAyahMemorized(Number(index), Number(item.index))
                      }
                    >
                      <IconSymbol
                        family="MaterialCommunityIcons"
                        name={
                          isAyahMemorized
                            ? "check-circle"
                            : "checkbox-blank-circle-outline"
                        }
                        size={22}
                        color={isAyahMemorized ? theme.success : theme.text.level4}
                      />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => handleToggleFavorite(item)}
                    >
                      <IconSymbol
                        family="Ionicons"
                        name={isFav ? "heart" : "heart-outline"}
                        size={22}
                        color={isFav ? theme.error : theme.text.level4}
                      />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => {
                        if (isBookmarked) setMemorizeBookmark(null, null);
                        else
                          setMemorizeBookmark(
                            Number(index),
                            Number(item.index),
                          );
                      }}
                    >
                      <IconSymbol
                        family="Ionicons"
                        name={isBookmarked ? "bookmark" : "bookmark-outline"}
                        size={22}
                        color={isBookmarked ? theme.accent : theme.text.level4}
                      />
                    </TouchableOpacity>
                  </View>
                  <View style={{ width: "90%" }}>
                    <Text allowFontScaling={false} style={[styles.arabicText, { color: theme.text.level1 }]}>
                      {item.text}
                    </Text>
                  </View>
                </View>
                {item.transliteration && (
                  <Text
                    allowFontScaling={false}
                    style={[styles.transliterationText, { color: theme.success }]}
                  >
                    {item.transliteration}
                  </Text>
                )}
                {item.translation && (
                  <Text allowFontScaling={false} style={[styles.translationText, { color: theme.text.level3 }]}>
                    {item.translation}
                  </Text>
                )}
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={{ padding: 20, alignItems: "center" }}>
            <Text
              allowFontScaling={false}
              style={{ color: theme.text.level4, fontSize: 16 }}
            >
              Arama sonucu bulunamadı.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

export default Sura;

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  bismillahText: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
  },
  suraItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderStyle: "dashed",
  },
  indexCircle: {
    width: 35,
    paddingVertical: 10,
    borderRadius: 15,
    paddingHorizontal: 4,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 5,
    gap: 10, // DİKKAT: 4 İkon sığsın diye aralık biraz kısıldı
  },
  suraIndex: {
    fontSize: 14,
    fontWeight: "bold",
  },
  textContainer: {
    flex: 1,
  },
  arabicText: {
    fontSize: 32,
    fontWeight: "bold",
    textAlign: "right",
  },
  translationText: {
    fontSize: 15,
    textAlign: "left",
    marginTop: 6,
    lineHeight: 22,
  },
  transliterationText: {
    fontSize: 16,
    textAlign: "left",
    marginTop: 6,
    fontStyle: "italic",
    lineHeight: 24,
  },
});
