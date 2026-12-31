import AssistantSheet, { AyahInfo } from "@/components/AssistantSheet";
import IconSymbol from "@/components/IconSymbol";
import NumberBadge from "@/components/NumberBadge";
import QuranScrollJumpButtons from "@/components/QuranScrollJumpButtons";
import {
  TilavetSajdahChip,
  TilavetSajdahModal,
} from "@/components/TilavetSajdahGuide";
import { useQuranAudioPlayer } from "@/context/QuranAudioPlayerContext";
import { useQuran } from "@/context/QuranContext";
import { useSettings } from "@/context/SettingsContext";
import { useUserContent } from "@/context/UserContentContext";
import { useTheme } from "@/hooks/useTheme";
import juzMapping from "@/json/quran/core/JuzMapping.json";
import quran from "@/json/quran/core/Quran.json";
import quranInfo from "@/json/quran/core/QuranInfo.json";
import yusufAliData from "@/json/quran/translations/Abdullah_Yusuf_Ali.json";
import diyanetData from "@/json/quran/translations/Diyanet_isleri.json";
import elmaliliData from "@/json/quran/translations/Elmalili_Hamdi_Yazir.json";
import saheehData from "@/json/quran/translations/Saheeh_International.json";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const getOfflineSuraAyahs = (
  suraIdx: string,
  translId: string,
): { _index: string; _text: string }[] => {
  let src: any;
  if (translId === "offline.elmalili") src = elmaliliData;
  else if (translId === "offline.saheeh") src = saheehData;
  else if (translId === "offline.yusufali") src = yusufAliData;
  else src = diyanetData; // offline.diyanet (varsayılan)
  return (
    (src as any).quran.sura.find((s: any) => s._index === suraIdx)?.aya ?? []
  );
};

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

/** Çevrimiçi meallerin uygulamayla gelen karşılıkları */
const LOCAL_TRANSLATIONS: Record<string, string> = {
  "tr.diyanet": "offline.diyanet",
  "en.sahih": "offline.saheeh",
  "en.yusufali": "offline.yusufali",
};

const Juz = () => {
  // DİKKAT: Cüz numarası (cuzNo) alıyoruz, Sure numarası (index) değil.
  const { cuzNo, targetAyah, targetSura } = useLocalSearchParams<{
    cuzNo: string;
    targetAyah?: string;
    targetSura?: string;
  }>();
  const [ayahs, setAyahs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Meal ve Okunuşun kapalı gelip tıklayınca açılması için state
  const [expandedAyahs, setExpandedAyahs] = useState<string[]>([]);
  const [aiAyah, setAiAyah] = useState<AyahInfo | null>(null);

  const flatListRef = useRef<FlatList>(null);
  const scrollJumpStateRef = useRef({
    canScrollToTop: false,
    canScrollToBottom: false,
  });
  const listMetricsRef = useRef({
    offsetY: 0,
    contentHeight: 0,
    viewportHeight: 0,
  });
  const [scrollJumpState, setScrollJumpState] = useState({
    canScrollToTop: false,
    canScrollToBottom: false,
  });
  const [sajdahGuideVisible, setSajdahGuideVisible] = useState(false);

  const { favorites, setFavorites } = useUserContent();
  const { quranState, setBookmark } = useQuran();
  const {
    currentTrack,
    status: audioStatus,
    playAyah,
    playTranslation,
    registerTranslations,
    focusRequestId,
  } = useQuranAudioPlayer();
  const { settingsState: settings } = useSettings(); // settings.language için
  const { quranOfflineMode, quranTranslation } = settings;
  const theme = useTheme();

  useEffect(() => {
    let cancelled = false; // başka cüze geçilince eski yanıt yazılmasın
    const fetchJuzData = async () => {
      const cuzInfo = juzMapping.find((c) => c.cuz === Number(cuzNo));
      if (!cuzInfo) {
        setLoading(false);
        return;
      }

      let localAyahs: any[] = [];
      for (let s = cuzInfo.start.sura; s <= cuzInfo.end.sura; s++) {
        const sura = quran.sura.find((x) => String(x.index) === String(s));
        const sInfo = quranInfo.sura.find((x) => String(x.index) === String(s));
        if (!sura) continue;

        const startAyah = s === cuzInfo.start.sura ? cuzInfo.start.ayah : 1;
        const endAyah =
          s === cuzInfo.end.sura ? cuzInfo.end.ayah : sura.aya.length;

        const selectedAyahs = sura.aya.filter(
          (a) => Number(a.index) >= startAyah && Number(a.index) <= endAyah,
        );

        localAyahs.push(
          ...selectedAyahs.map((a) => ({
            ...a,
            suraIndex: s,
            suraName: sInfo?.turkishName || sura.name,
          })),
        );
      }

      /** Uygulamayla gelen meal; internet yokken de gösterilir. */
      const withLocalTranslation = () => {
        const translationId = LOCAL_TRANSLATIONS[quranTranslation] ?? quranTranslation;
        const texts = new Map<string, string>();
        new Set(localAyahs.map((a) => String(a.suraIndex))).forEach((suraIndex) =>
          getOfflineSuraAyahs(suraIndex, translationId).forEach((a) =>
            texts.set(`${suraIndex}:${a._index}`, a._text),
          ),
        );
        return localAyahs.map((aya) => ({
          ...aya,
          translation: texts.get(`${aya.suraIndex}:${aya.index}`) ?? null,
          transliteration: null,
        }));
      };

      // ── Çevrimdışı mod ────────────────────────────────────────
      if (quranOfflineMode) {
        setAyahs(withLocalTranslation());
        setLoading(false);
        return;
      }

      // ── Çevrimiçi mod ─────────────────────────────────────────
      const activeLang = quranTranslation.startsWith("offline.")
        ? "tr.diyanet"
        : quranTranslation;
      const cacheKey = `quran_juz_cache_${cuzNo}_${activeLang}`;

      try {
        const cached = await AsyncStorage.getItem(cacheKey);
        if (cancelled) return;
        if (cached) {
          setAyahs(JSON.parse(cached));
          setLoading(false);
          return;
        }
      } catch {}

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      try {
        const [mealRes, okunusRes] = await Promise.all([
          fetch(`https://api.alquran.cloud/v1/juz/${cuzNo}/${activeLang}`, { signal: controller.signal }),
          fetch(`https://api.alquran.cloud/v1/juz/${cuzNo}/tr.transliteration`, { signal: controller.signal }),
        ]);
        if (!mealRes.ok || !okunusRes.ok) throw new Error("API Hatası");

        const mealData = await mealRes.json();
        const okunusData = await okunusRes.json();

        // Sıra numarasıyla değil sure:ayet ile eşle; tek bir kayma bütün cüzün
        // mealini yanlış ayete düşürürdü.
        const byRef = (data: any) =>
          new Map<string, string>(
            data.data.ayahs.map((a: any) => [`${a.surah.number}:${a.numberInSurah}`, a.text]),
          );
        const meals = byRef(mealData);
        const readings = byRef(okunusData);
        const combined = localAyahs.map((aya) => ({
          ...aya,
          translation: meals.get(`${aya.suraIndex}:${aya.index}`) || null,
          transliteration: readings.get(`${aya.suraIndex}:${aya.index}`) || null,
        }));

        if (!cancelled) setAyahs(combined);
        AsyncStorage.setItem(cacheKey, JSON.stringify(combined)).catch(
          () => {},
        );
      } catch (error) {
        console.warn("API çekilemedi, yerel meal gösteriliyor.", error);
        if (!cancelled) setAyahs(withLocalTranslation());
      } finally {
        clearTimeout(timeoutId);
        if (!cancelled) setLoading(false);
      }
    };

    fetchJuzData();
    return () => {
      cancelled = true;
    };
  }, [cuzNo, quranOfflineMode, quranTranslation]);

  const focusAyahInList = useCallback(
    (suraIndex: number, ayahIndex: number) => {
      if (!settings.quranAudioFocusAyah) return;

      const targetIndex = ayahs.findIndex(
        (a) =>
          Number(a.suraIndex) === suraIndex && Number(a.index) === ayahIndex,
      );
      if (targetIndex === -1) return;

      setTimeout(() => {
        flatListRef.current?.scrollToIndex({
          index: targetIndex,
          animated: true,
          viewPosition: 0.28,
        });
      }, 120);
    },
    [ayahs, settings.quranAudioFocusAyah],
  );

  // Otomatik Kaydırma Mantığı
  useEffect(() => {
    if (!loading && targetAyah && ayahs.length > 0) {
      const targetIndex = ayahs.findIndex(
        (a) =>
          String(a.index) === String(targetAyah) &&
          (!targetSura || String(a.suraIndex) === String(targetSura)),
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
  }, [loading, targetAyah, targetSura, ayahs]);

  useEffect(() => {
    if (!ayahs.length) return;

    const grouped = new Map<
      number,
      { ayahIndex: number; text: string | null }[]
    >();
    ayahs.forEach((ayah) => {
      const suraIndex = Number(ayah.suraIndex);
      const existing = grouped.get(suraIndex) ?? [];
      existing.push({
        ayahIndex: Number(ayah.index),
        text: ayah.translation,
      });
      grouped.set(suraIndex, existing);
    });

    grouped.forEach((translations, suraIndex) => {
      registerTranslations(suraIndex, translations);
    });
  }, [ayahs, registerTranslations]);

  useEffect(() => {
    if (
      currentTrack &&
      settings.quranAudioFocusAyah &&
      ayahs.some(
        (ayah) =>
          Number(ayah.suraIndex) === currentTrack.suraIndex &&
          Number(ayah.index) === currentTrack.ayahIndex,
      )
    ) {
      focusAyahInList(currentTrack.suraIndex, currentTrack.ayahIndex);
    }
  }, [
    currentTrack,
    focusRequestId,
    ayahs,
    settings.quranAudioFocusAyah,
    focusAyahInList,
  ]);

  const handleToggleFavorite = (ayahItem: any) => {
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

  const syncScrollJumpState = useCallback(() => {
    const { offsetY, contentHeight, viewportHeight } = listMetricsRef.current;
    if (!contentHeight || !viewportHeight) return;

    const distanceFromBottom = contentHeight - (offsetY + viewportHeight);
    const nextState = {
      canScrollToTop: offsetY > 320,
      canScrollToBottom: distanceFromBottom > 320,
    };

    if (
      scrollJumpStateRef.current.canScrollToTop !== nextState.canScrollToTop ||
      scrollJumpStateRef.current.canScrollToBottom !==
        nextState.canScrollToBottom
    ) {
      scrollJumpStateRef.current = nextState;
      setScrollJumpState(nextState);
    }
  }, []);

  const updateScrollJumpState = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
      listMetricsRef.current = {
        offsetY: contentOffset.y,
        contentHeight: contentSize.height,
        viewportHeight: layoutMeasurement.height,
      };
      syncScrollJumpState();
    },
    [syncScrollJumpState],
  );

  const handleContentSizeChange = useCallback(
    (_width: number, height: number) => {
      listMetricsRef.current.contentHeight = height;
      syncScrollJumpState();
    },
    [syncScrollJumpState],
  );

  const handleListLayout = useCallback(
    (event: LayoutChangeEvent) => {
      listMetricsRef.current.viewportHeight = event.nativeEvent.layout.height;
      syncScrollJumpState();
    },
    [syncScrollJumpState],
  );

  const scrollToTop = useCallback(() => {
    flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, []);

  const scrollToBottom = useCallback(() => {
    flatListRef.current?.scrollToEnd({ animated: true });
  }, []);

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
        onLayout={handleListLayout}
        onScroll={updateScrollJumpState}
        scrollEventThrottle={64}
        onContentSizeChange={handleContentSizeChange}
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
        contentContainerStyle={styles.listContent}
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
                (a: any) => String(a.ayahIndex) === String(item.index),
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
          const isExpanded =
            settings.juzMealDisplay === "auto" ||
            expandedAyahs.includes(uniqueId);
          const isCurrentAudioAyah =
            currentTrack?.suraIndex === Number(item.suraIndex) &&
            currentTrack?.ayahIndex === Number(item.index);
          const isCurrentRecitationAyah =
            isCurrentAudioAyah && currentTrack?.source === "recitation";
          const isCurrentTranslationAyah =
            isCurrentAudioAyah && currentTrack?.source === "translation";
          const isAudioLoading =
            isCurrentRecitationAyah && audioStatus === "loading";
          const isTranslationLoading =
            isCurrentTranslationAyah && audioStatus === "loading";
          const isAudioPlaying =
            isCurrentRecitationAyah && audioStatus === "playing";
          const isTranslationPlaying =
            isCurrentTranslationAyah && audioStatus === "playing";
          const isAudioPaused =
            isCurrentRecitationAyah && audioStatus === "paused";
          const isTranslationPaused =
            isCurrentTranslationAyah && audioStatus === "paused";
          const hasTranslation = Boolean(item.translation?.trim());

          return (
            <View>
              {index === 0 && settings.juzMealDisplay === "tap" && (
                <Text
                  allowFontScaling={false}
                  style={{
                    color: theme.text.level4,
                    fontSize: 12,
                    textAlign: "center",
                    marginTop: 6,
                  }}
                >
                  Okunuş ve meal için ayete dokunun
                </Text>
              )}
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
                activeOpacity={settings.juzMealDisplay === "tap" ? 0.7 : 1}
                onPress={
                  settings.juzMealDisplay === "tap"
                    ? () => toggleExpand(uniqueId)
                    : undefined
                }
                style={[
                  styles.suraItem,
                  {
                    borderBottomColor: isBookmarked
                      ? theme.accent
                      : theme.ui.level3,
                  },
                  isCurrentAudioAyah && [
                    styles.playingSuraItem,
                    {
                      backgroundColor: theme.success + "10",
                      borderColor: theme.success + "85",
                      borderLeftColor: theme.success,
                    },
                  ],
                ]}
              >
                <View style={styles.textContainer}>
                  {isSajdah && (
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        alignSelf: "flex-end",
                        marginBottom: 10,
                        gap: 8,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          backgroundColor: `${theme.warning}33`,
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 12,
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
                      <TilavetSajdahChip
                        onPress={() => setSajdahGuideVisible(true)}
                      />
                    </View>
                  )}

                  <View
                    style={{
                      flex: 1,
                      flexDirection: "row",
                      justifyContent: "space-between",
                    }}
                  >
                    <View
                      style={[
                        styles.indexCircle,
                        { backgroundColor: theme.ui.level2 },
                      ]}
                    >
                      <NumberBadge
                        index={item.index}
                        isFullyMemorized={isFav}
                        theme={theme}
                        size="sm"
                      />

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
                        onPress={() =>
                          setAiAyah({
                            arabicText: item.text,
                            translation: item.translation,
                            suraIndex: String(item.suraIndex),
                            ayahIndex: String(item.index),
                            suraName: item.suraName,
                          })
                        }
                      >
                        <IconSymbol
                          family="Ionicons"
                          name="sparkles"
                          size={20}
                          color={theme.brand.purple}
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
                          color={
                            isBookmarked ? theme.accent : theme.text.level4
                          }
                        />
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={(event) => {
                          event.stopPropagation?.();
                          playAyah({
                            suraIndex: Number(item.suraIndex),
                            ayahIndex: Number(item.index),
                            origin: {
                              screen: "juz",
                              cuzNo: Number(cuzNo),
                            },
                          });
                        }}
                        disabled={isAudioLoading}
                        style={[
                          styles.audioButton,
                          {
                            backgroundColor: isCurrentRecitationAyah
                              ? theme.success + "22"
                              : "transparent",
                          },
                        ]}
                      >
                        {isAudioLoading ? (
                          <ActivityIndicator size={18} color={theme.success} />
                        ) : (
                          <IconSymbol
                            family="Ionicons"
                            name={
                              isAudioPlaying
                                ? "pause-circle"
                                : isAudioPaused
                                  ? "play-circle"
                                  : "volume-high-outline"
                            }
                            size={23}
                            color={
                              isCurrentRecitationAyah
                                ? theme.success
                                : theme.text.level4
                            }
                          />
                        )}
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={(event) => {
                          event.stopPropagation?.();
                          if (!item.translation) return;
                          playTranslation({
                            suraIndex: Number(item.suraIndex),
                            ayahIndex: Number(item.index),
                            text: item.translation,
                            origin: {
                              screen: "juz",
                              cuzNo: Number(cuzNo),
                            },
                          });
                        }}
                        disabled={!hasTranslation || isTranslationLoading}
                        style={[
                          styles.audioButton,
                          {
                            backgroundColor: isCurrentTranslationAyah
                              ? theme.accent + "22"
                              : "transparent",
                            opacity: hasTranslation ? 1 : 0.35,
                          },
                        ]}
                      >
                        {isTranslationLoading ? (
                          <ActivityIndicator size={18} color={theme.accent} />
                        ) : (
                          <IconSymbol
                            family="MaterialCommunityIcons"
                            name={
                              isTranslationPlaying
                                ? "account-tie-voice"
                                : isTranslationPaused
                                  ? "account-tie-voice-off"
                                  : "account-tie-voice-outline"
                            }
                            size={23}
                            color={
                              isCurrentTranslationAyah
                                ? theme.accent
                                : theme.text.level4
                            }
                          />
                        )}
                      </TouchableOpacity>
                    </View>
                    <View style={{ width: "90%" }}>
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.arabicText,
                          {
                            color: isCurrentAudioAyah
                              ? theme.success
                              : theme.text.level1,
                          },
                        ]}
                      >
                        {item.text}
                      </Text>
                    </View>
                  </View>

                  {isExpanded && item.transliteration && (
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.transliterationText,
                        { color: theme.success },
                      ]}
                    >
                      {item.transliteration}
                    </Text>
                  )}
                  {isExpanded && item.translation && (
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.translationText,
                        { color: theme.text.level3 },
                      ]}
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
      <QuranScrollJumpButtons
        canScrollToTop={scrollJumpState.canScrollToTop}
        canScrollToBottom={scrollJumpState.canScrollToBottom}
        onScrollToTop={scrollToTop}
        onScrollToBottom={scrollToBottom}
      />
      <TilavetSajdahModal
        visible={sajdahGuideVisible}
        onClose={() => setSajdahGuideVisible(false)}
      />
      <AssistantSheet
        visible={!!aiAyah}
        onClose={() => setAiAyah(null)}
        ayahContext={aiAyah}
      />
    </SafeAreaView>
  );
};

export default Juz;

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: 132,
  },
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
  playingSuraItem: {
    marginHorizontal: 10,
    marginVertical: 6,
    borderWidth: 1,
    borderLeftWidth: 4,
    borderRadius: 18,
    borderStyle: "solid",
    padding: 15,
  },
  indexCircle: {
    width: 35,
    paddingVertical: 10,
    borderRadius: 15,
    paddingHorizontal: 4,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 5,
    gap: 8,
  },
  audioButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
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
