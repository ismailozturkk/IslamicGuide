import IconSymbol from "@/components/IconSymbol";
import { useQuran } from "@/context/QuranContext";
import { useSettings } from "@/context/SettingsContext";
import { useUserContent } from "@/context/UserContentContext";
import juzMapping from "@/json/JuzMapping.json";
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
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Kur'an-ı Kerim'deki 14 Tilavet Secdesi Ayeti (SureNo-AyetNo)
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

const Juz = () => {
  // DİKKAT: Cüz numarası (cuzNo) alıyoruz, Sure numarası (index) değil.
  const { cuzNo, targetAyah } = useLocalSearchParams();
  const [ayahs, setAyahs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Meal ve Okunuşun kapalı gelip tıklayınca açılması için state
  const [expandedAyahs, setExpandedAyahs] = useState<string[]>([]);

  const flatListRef = useRef<FlatList>(null);

  const { favorites, setFavorites } = useUserContent();
  const { quranState, setBookmark } = useQuran();
  const { settingsState: settings } = useSettings(); // settings.language için
  const theme = useTheme();

  useEffect(() => {
    const fetchJuzData = async () => {
      const cuzInfo = juzMapping.find((c) => c.cuz === Number(cuzNo));
      if (!cuzInfo) return;

      let localAyahs = [];
      for (let s = cuzInfo.start.sura; s <= cuzInfo.end.sura; s++) {
        const sura = quran.sura.find((x) => String(x.index) === String(s));
        const sInfo = quranInfo.sura.find((x) => String(x.index) === String(s));
        if (!sura) continue;

        let startAyah = s === cuzInfo.start.sura ? cuzInfo.start.ayah : 1;
        let endAyah =
          s === cuzInfo.end.sura ? cuzInfo.end.ayah : sura.aya.length;

        const selectedAyahs = sura.aya.filter(
          (a) => Number(a.index) >= startAyah && Number(a.index) <= endAyah,
        );

        const mapped = selectedAyahs.map((a) => ({
          ...a,
          suraIndex: s,
          suraName: sInfo?.turkishName || sura.name,
        }));
        localAyahs.push(...mapped);
      }

      try {
        const [mealRes, okunusRes] = await Promise.all([
          fetch(`https://api.alquran.cloud/v1/juz/${cuzNo}/tr.diyanet`),
          fetch(`https://api.alquran.cloud/v1/juz/${cuzNo}/tr.transliteration`),
        ]);

        const mealData = await mealRes.json();
        const okunusData = await okunusRes.json();

        const combined = localAyahs.map((aya, i) => ({
          ...aya,
          translation: mealData.data.ayahs[i]?.text || null,
          transliteration: okunusData.data.ayahs[i]?.text || null,
        }));

        setAyahs(combined);
      } catch (error) {
        console.warn("API Çekilemedi, Sadece Arapça gösteriliyor.", error);
        setAyahs(localAyahs);
      } finally {
        setLoading(false);
      }
    };

    fetchJuzData();
  }, [cuzNo]);

  // Otomatik Kaydırma Mantığı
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
            viewPosition: 0.2, // BURASI ÖNEMLİ
          });
        }, 500);
      }
    }
  }, [loading, targetAyah, ayahs]);

  const handleToggleFavorite = (ayahItem) => {
    const suraIndexStr = String(ayahItem.suraIndex);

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

  const toggleExpand = (uniqueId: string) => {
    setExpandedAyahs((prev) =>
      prev.includes(uniqueId)
        ? prev.filter((id) => id !== uniqueId)
        : [...prev, uniqueId],
    );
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
          // 1. Ayetin tahmini konumunu hesapla (Ortalama yükseklik veya 150px varsay)
          const approximateOffset =
            (info.averageItemLength || 150) * info.index;

          // 2. O bölgeye animasyonsuz zıplayarak FlatList'i o kısmı çizmeye zorla
          flatListRef.current?.scrollToOffset({
            offset: approximateOffset,
            animated: false,
          });

          // 3. O bölge çizildikten (render) hemen sonra hedef ayete nokta atışı git
          setTimeout(() => {
            flatListRef.current?.scrollToIndex({
              index: info.index,
              animated: true,
              viewPosition: 0.2, // Ayeti ekranın üst-ortasına hizalar
            });
          }, 200);
        }}
        data={ayahs}
        keyExtractor={(item) => `${item.suraIndex}-${item.index}`}
        ListHeaderComponent={
          <View style={{ padding: 16 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                paddingBottom: 15,
                borderBottomWidth: 1,
                borderBottomColor: theme.ui.level3,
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
                {cuzNo}. Cüz
              </Text>
              <IconSymbol
                name="book-open"
                family="MaterialCommunityIcons"
                size={20}
                color={theme.text.level3}
              />
            </View>
          </View>
        }
        renderItem={({ item, index }) => {
          const isFav = favorites.some(
            (fav) =>
              fav.item_type === "ayah_group" &&
              String(fav.item_id) === String(item.suraIndex) &&
              fav.content.some(
                (a) => String(a.ayahIndex) === String(item.index),
              ),
          );

          const isBookmarked =
            quranState.lastReadBookmark?.cuzNo === Number(cuzNo) &&
            quranState.lastReadBookmark?.suraIndex === item.suraIndex &&
            String(quranState.lastReadBookmark?.ayahIndex) ===
              String(item.index);

          const isSajdah = SAJDAH_AYAHS.includes(
            `${item.suraIndex}-${item.index}`,
          );
          const showSuraHeader =
            index === 0 || ayahs[index - 1].suraIndex !== item.suraIndex;

          const uniqueId = `${item.suraIndex}-${item.index}`;
          const isExpanded = expandedAyahs.includes(uniqueId);

          return (
            <View>
              {showSuraHeader && (
                <View
                  style={{
                    backgroundColor: theme.ui.level2,
                    padding: 10,
                    marginHorizontal: 16,
                    borderRadius: 10,
                    marginTop: 10,
                    alignItems: "center",
                  }}
                >
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: theme.accent,
                      fontWeight: "bold",
                      fontSize: 16,
                    }}
                  >
                    {item.suraName}
                  </Text>
                </View>
              )}

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => toggleExpand(uniqueId)}
                style={[
                  styles.suraItem,
                  { borderBottomColor: isBookmarked ? theme.accent : theme.ui.level3 },
                ]}
              >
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
                    }}
                  >
                    <View style={[styles.indexCircle, { backgroundColor: theme.ui.level2 }]}>
                      <Text allowFontScaling={false} style={[styles.suraIndex, { color: theme.text.level1 }]}>
                        {item.index}
                      </Text>

                      <TouchableOpacity
                        onPress={() => handleToggleFavorite(item)}
                        style={{ marginTop: 0 }}
                      >
                        <IconSymbol
                          family="Ionicons"
                          name={isFav ? "heart" : "heart-outline"}
                          size={24}
                          color={isFav ? theme.error : theme.text.level4}
                        />
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => {
                          if (isBookmarked) setBookmark(null, null, null);
                          else
                            setBookmark(
                              Number(cuzNo),
                              item.suraIndex,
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

                  {isExpanded && item.transliteration && (
                    <Text
                      allowFontScaling={false}
                      style={[styles.transliterationText, { color: theme.success }]}
                    >
                      {item.transliteration}
                    </Text>
                  )}
                  {isExpanded && item.translation && (
                    <Text
                      allowFontScaling={false}
                      style={[styles.translationText, { color: theme.text.level3 }]}
                    >
                      {item.translation}
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
};

export default Juz;

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  suraItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderStyle: "dashed",
  },
  indexCircle: {
    width: 35,
    maxHeight: 110,
    paddingVertical: 10,
    borderRadius: 15,
    paddingHorizontal: 4,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 5,
    gap: 12,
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
    lineHeight: 45,
  },
  translationText: {
    fontSize: 15,
    textAlign: "left",
    marginTop: 12,
    lineHeight: 22,
  },
  transliterationText: {
    fontSize: 16,
    textAlign: "left",
    marginTop: 12,
    fontStyle: "italic",
    lineHeight: 24,
  },
});
