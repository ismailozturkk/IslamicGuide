import IconSymbol from "@/components/IconSymbol";
import { useQuran } from "@/context/QuranContext";
import { useUserContent } from "@/context/UserContentContext";
import quran from "@/json/Quran.json";
import quranInfo from "@/json/QuranInfo.json";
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
  const { index, targetAyah } = useLocalSearchParams();
  const [ayahs, setAyahs] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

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
      } catch (error) {
        console.warn(
          "Timeout veya Hata! Yerel veriye dönülüyor:",
          error.message,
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

  const handleToggleFavorite = (ayahItem) => {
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
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#FFD600" />
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0F172A" }}>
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
                  color="#7495e2"
                />
              </TouchableOpacity>
              <Text
                style={{
                  fontSize: 24,
                  fontWeight: "bold",
                  color: "#fff",
                  textAlign: "center",
                }}
              >
                {suraName}
              </Text>
              <IconSymbol
                name="book-open"
                family="MaterialCommunityIcons"
                size={20}
                color="#7495e2"
              />
            </View>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "flex-start",
                gap: 5,
                backgroundColor: "#1e293b",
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
                color="#7495e2"
              />
              <TextInput
                placeholder="Ayet numaraları (- ile çoklu arama) ile veya kelime ile ara..."
                placeholderTextColor={"#7495e262"}
                value={searchQuery}
                onChangeText={(text) => setSearchQuery(text)}
                style={{
                  color: "#7495e2",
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
                borderBottomColor: "#1E293B",
                borderStyle: "dashed",
              }}
            >
              <Text style={styles.bismillahText}>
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
                (a) => String(a.ayahIndex) === String(item.index),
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
            <View style={styles.suraItem}>
              <View style={styles.textContainer}>
                {isSajdah && (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      backgroundColor: "#f59e0b33",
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
                      color="#f59e0b"
                    />
                    <Text
                      style={{
                        color: "#f59e0b",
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
                  <View style={styles.indexCircle}>
                    <Text style={styles.suraIndex}>{item.index}</Text>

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
                        color={isAyahMemorized ? "#10b981" : "#64748B"}
                      />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => handleToggleFavorite(item)}
                    >
                      <IconSymbol
                        family="Ionicons"
                        name={isFav ? "heart" : "heart-outline"}
                        size={22}
                        color={isFav ? "#ef4444" : "#64748B"}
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
                        color={isBookmarked ? "#03a8f4" : "#64748B"}
                      />
                    </TouchableOpacity>
                  </View>
                  <View style={{ width: "90%" }}>
                    <Text style={styles.arabicText}>{item.text}</Text>
                  </View>
                </View>
                {item.transliteration && (
                  <Text style={styles.transliterationText}>
                    {item.transliteration}
                  </Text>
                )}
                {item.translation && (
                  <Text style={styles.translationText}>{item.translation}</Text>
                )}
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={{ padding: 20, alignItems: "center" }}>
            <Text style={{ color: "#94A3B8", fontSize: 16 }}>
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
    backgroundColor: "#0F172A",
  },
  bismillahText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#ffed93",
    textAlign: "center",
  },
  suraItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#1E293B",
    borderStyle: "dashed",
  },
  indexCircle: {
    width: 35,
    paddingVertical: 10,
    borderRadius: 15,
    backgroundColor: "#1E293B",
    paddingHorizontal: 4,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 5,
    gap: 10, // DİKKAT: 4 İkon sığsın diye aralık biraz kısıldı
  },
  suraIndex: {
    fontSize: 14,
    color: "#7495e2",
    fontWeight: "bold",
  },
  textContainer: {
    flex: 1,
  },
  arabicText: {
    fontSize: 32,
    fontWeight: "bold",
    textAlign: "right",
    color: "#ffed93",
  },
  translationText: {
    fontSize: 15,
    color: "#94A3B8",
    textAlign: "left",
    marginTop: 6,
    lineHeight: 22,
  },
  transliterationText: {
    fontSize: 16,
    color: "#34D399",
    textAlign: "left",
    marginTop: 6,
    fontStyle: "italic",
    lineHeight: 24,
  },
});
