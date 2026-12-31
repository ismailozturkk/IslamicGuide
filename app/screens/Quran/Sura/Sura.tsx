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
import quran from "@/json/quran/core/Quran.json";
import quranInfo from "@/json/quran/core/QuranInfo.json";
import yusufAliData from "@/json/quran/translations/Abdullah_Yusuf_Ali.json";
import diyanetData from "@/json/quran/translations/Diyanet_isleri.json";
import elmaliliData from "@/json/quran/translations/Elmalili_Hamdi_Yazir.json";
import saheehData from "@/json/quran/translations/Saheeh_International.json";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Offline çeviri: sureye ait ayet metinlerini döner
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

/** Çevrimiçi meallerin uygulamayla gelen karşılıkları */
const LOCAL_TRANSLATIONS: Record<string, string> = {
  "tr.diyanet": "offline.diyanet",
  "en.sahih": "offline.saheeh",
  "en.yusufali": "offline.yusufali",
};

interface AyahItem {
  index: string;
  text: string;
  bismillah?: string;
  translation?: string | null;
  transliteration?: string | null;
}

const ARABIC_DIACRITICS_REGEX =
  /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed]/g;

const toWesternDigits = (value: string) =>
  value
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0));

const normalizeSearchText = (value?: string | null) => {
  if (!value) return "";

  return toWesternDigits(value)
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(ARABIC_DIACRITICS_REGEX, "")
    .replace(/\u0640/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ئ/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ة/g, "ه")
    .replace(/ı/g, "i")
    .replace(/['’‘`´]/g, "")
    .replace(/[^\w\u0600-\u06ff]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const parseAyahNumberSearch = (
  rawQuery: string,
  maxAyahIndex: number,
): Set<string> | null => {
  const query = toWesternDigits(rawQuery)
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/\b(ayet|ayeti|ayah|verse|verses)\b/g, " ")
    .trim();

  if (!query || /[^0-9\s,.;:\-–—]/.test(query)) return null;

  const targets = new Set<string>();
  const addTarget = (value: number) => {
    if (Number.isInteger(value) && value >= 1 && value <= maxAyahIndex) {
      targets.add(String(value));
    }
  };

  const rangeRegex = /(\d+)\s*[-–—]\s*(\d+)/g;
  let match: RegExpExecArray | null;
  while ((match = rangeRegex.exec(query)) !== null) {
    const start = Number(match[1]);
    const end = Number(match[2]);
    const from = Math.min(start, end);
    const to = Math.max(start, end);

    for (let ayahIndex = from; ayahIndex <= to; ayahIndex += 1) {
      addTarget(ayahIndex);
    }
  }

  query.replace(rangeRegex, " ").replace(/\d+/g, (numberText) => {
    addTarget(Number(numberText));
    return "";
  });

  return targets;
};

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
  const { index, targetAyah, hifzMode: initialHifzMode } =
    useLocalSearchParams<{
      index: string;
      targetAyah?: string;
      hifzMode?: string;
    }>();
  const [ayahs, setAyahs] = useState<AyahItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const { settingsState } = useSettings();

  const theme = useTheme();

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

  // YENİ: toggleAyahMemorized eklendi
  const { favorites, setFavorites } = useUserContent();
  const {
    quranState,
    setMemorizeBookmark,
    toggleAyahMemorized,
  } = useQuran();
  const {
    currentTrack,
    status: audioStatus,
    playAyah,
    playTranslation,
    registerTranslations,
    focusRequestId,
  } = useQuranAudioPlayer();

  const [selectedLang] = useState("tr.diyanet");
  const [selectedLangTransliteration] = useState("tr.transliteration");
  const [expandedAyahs, setExpandedAyahs] = useState<string[]>([]);
  const [hiddenHifzAyahs, setHiddenHifzAyahs] = useState<string[]>([]);
  const [sajdahGuideVisible, setSajdahGuideVisible] = useState(false);
  const [aiAyah, setAiAyah] = useState<AyahInfo | null>(null);
  const [copiedAyahId, setCopiedAyahId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedAyahs((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const toggleHifzAyahVisibility = (id: string) => {
    setHiddenHifzAyahs((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const suraList = quran?.sura || [];
  const suraName = quranInfo?.sura[Number(index) - 1]?.turkishName || "";
  const localSuraItem = suraList.find(
    (s) => s.index.toString() === index?.toString(),
  );
  const currentSuraIndex = Number(index);
  const nextSuraItem = useMemo(
    () => quranInfo?.sura.find((s) => s.index === currentSuraIndex + 1),
    [currentSuraIndex],
  );

  useEffect(() => {
    let cancelled = false; // başka sureye geçilince eski yanıt yazılmasın
    const { quranOfflineMode, quranTranslation } = settingsState;

    /** Uygulamayla gelen meal; internet yokken de gösterilir. */
    const withLocalTranslation = (): AyahItem[] => {
      const localTranslations = new Map(
        getOfflineSuraAyahs(String(index), LOCAL_TRANSLATIONS[quranTranslation] ?? quranTranslation).map(
          (a) => [a._index, a._text],
        ),
      );
      return (localSuraItem?.aya ?? []).map((aya) => ({
        ...aya,
        translation: localTranslations.get(String(aya.index)) ?? null,
        transliteration: null,
      }));
    };

    const fetchTranslation = async () => {
      if (!localSuraItem) return;

      // ── Çevrimdışı mod: yerel JSON'dan çek, API'ye gitme ──────────
      if (quranOfflineMode) {
        setAyahs(withLocalTranslation());
        setLoading(false);
        return;
      }

      // ── Çevrimiçi mod ─────────────────────────────────────────────
      const activeLang = quranTranslation.startsWith("offline.")
        ? selectedLang
        : quranTranslation;
      const cacheKey = `quran_cache_${index}_${activeLang}_${selectedLangTransliteration}`;

      // 1. Cache kontrolü — varsa direkt kullan, API'ye gitme
      try {
        const cached = await AsyncStorage.getItem(cacheKey);
        if (cancelled) return;
        if (cached) {
          setAyahs(JSON.parse(cached));
          setLoading(false);
          return;
        }
      } catch {}

      // 2. Cache yok → API'den çek
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      try {
        const [mealRes, okunusRes] = await Promise.all([
          fetch(`https://api.alquran.cloud/v1/surah/${index}/${activeLang}`, {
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

        if (!cancelled) setAyahs(combinedAyahs);

        // 3. Başarılı çekim → cache'e yaz (hata olursa sessizce geç)
        AsyncStorage.setItem(cacheKey, JSON.stringify(combinedAyahs)).catch(
          () => {},
        );
      } catch (error) {
        console.warn(
          "Timeout veya Hata! Yerel veriye dönülüyor:",
          error instanceof Error ? error.message : String(error),
        );
        if (!cancelled) setAyahs(withLocalTranslation());
      } finally {
        clearTimeout(timeoutId);
        if (!cancelled) setLoading(false);
      }
    };

    fetchTranslation();
    return () => {
      cancelled = true;
    };
  }, [
    index,
    selectedLang,
    settingsState.quranOfflineMode,
    settingsState.quranTranslation,
    selectedLangTransliteration,
    localSuraItem,
  ]);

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

  useEffect(() => {
    if (!ayahs.length) return;

    setHiddenHifzAyahs(
      initialHifzMode === "1"
        ? ayahs.map((ayah) => String(ayah.index))
        : [],
    );
  }, [ayahs, initialHifzMode, index]);

  useEffect(() => {
    if (!ayahs.length) return;

    registerTranslations(
      Number(index),
      ayahs.map((ayah) => ({
        ayahIndex: Number(ayah.index),
        text: ayah.translation,
      })),
    );
  }, [ayahs, index, registerTranslations]);

  // ─── PERFORMANS OPTİMİZASYONLARI (O(1) Lookuplar) ──────────────────────
  const favoritedAyahIds = useMemo(() => {
    const set = new Set<string>();
    favorites.forEach((fav) => {
      if (
        fav.item_type === "ayah_group" &&
        String(fav.item_id) === String(index)
      ) {
        fav.content.forEach((a: any) => set.add(String(a.ayahIndex)));
      }
    });
    return set;
  }, [favorites, index]);

  const memorizedAyahIds = useMemo(() => {
    const set = new Set<string>();
    const memList = quranState.memorizedAyahs?.[Number(index)] || [];
    memList.forEach((id) => set.add(String(id)));
    return set;
  }, [quranState.memorizedAyahs, index]);

  const hifzStats = useMemo(() => {
    const totalAyahCount = ayahs.length;
    const memorizedCount = memorizedAyahIds.size;
    const nextAyah =
      ayahs.find((ayah) => !memorizedAyahIds.has(String(ayah.index))) ??
      ayahs[0];

    return {
      memorizedCount,
      nextAyahIndex: nextAyah ? String(nextAyah.index) : null,
      progress:
        totalAyahCount > 0
          ? Math.round((memorizedCount / totalAyahCount) * 100)
          : 0,
      totalAyahCount,
    };
  }, [ayahs, memorizedAyahIds]);

  const sajdahAyahIds = useMemo(() => {
    const set = new Set<string>();
    SAJDAH_AYAHS.forEach((id) => set.add(id));
    return set;
  }, []);
  // ───────────────────────────────────────────────────────────────────────

  const filteredAyahs = useMemo(() => {
    const rawQuery = searchQuery.trim();
    if (!rawQuery) return ayahs;

    const maxAyahIndex = ayahs.reduce(
      (max, ayah) => Math.max(max, Number(ayah.index) || 0),
      0,
    );
    const ayahNumberTargets = parseAyahNumberSearch(rawQuery, maxAyahIndex);

    if (ayahNumberTargets) {
      return ayahs.filter((item) =>
        ayahNumberTargets.has(String(item.index)),
      );
    }

    const normalizedQuery = normalizeSearchText(rawQuery);
    const queryTokens = normalizedQuery.split(" ").filter(Boolean);
    if (!queryTokens.length) return ayahs;

    return ayahs.filter((item) => {
      const normalizedAyahText = normalizeSearchText(item.text);
      const normalizedBismillah = normalizeSearchText(item.bismillah);
      const normalizedTranslation = normalizeSearchText(item.translation);
      const normalizedTransliteration = normalizeSearchText(
        item.transliteration,
      );
      const searchableText = [
        String(item.index),
        normalizedAyahText,
        normalizedBismillah,
        normalizedTranslation,
        normalizedTransliteration,
      ].join(" ");

      return (
        searchableText.includes(normalizedQuery) ||
        queryTokens.every((token) => searchableText.includes(token))
      );
    });
  }, [ayahs, searchQuery]);

  const focusAyahInList = useCallback(
    (ayahId: string) => {
      if (!settingsState.quranAudioFocusAyah) return;

      const targetIndex = filteredAyahs.findIndex(
        (ayah) => String(ayah.index) === ayahId,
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
    [filteredAyahs, settingsState.quranAudioFocusAyah],
  );

  const hasHiddenHifzAyahs = hiddenHifzAyahs.length > 0;

  const handleToggleAllHifzAyahs = () => {
    setHiddenHifzAyahs((prev) =>
      prev.length > 0 ? [] : ayahs.map((ayah) => String(ayah.index)),
    );
  };

  const handleGoToNextHifzAyah = () => {
    if (!hifzStats.nextAyahIndex) return;

    setMemorizeBookmark(Number(index), Number(hifzStats.nextAyahIndex));
    const targetIndex = filteredAyahs.findIndex(
      (ayah) => String(ayah.index) === hifzStats.nextAyahIndex,
    );
    if (targetIndex === -1) return;

    flatListRef.current?.scrollToIndex({
      index: targetIndex,
      animated: true,
      viewPosition: 0.28,
    });
  };

  useEffect(() => {
    if (
      currentTrack &&
      currentTrack.suraIndex === Number(index) &&
      settingsState.quranAudioFocusAyah
    ) {
      focusAyahInList(String(currentTrack.ayahIndex));
    }
  }, [
    currentTrack,
    focusRequestId,
    index,
    settingsState.quranAudioFocusAyah,
    focusAyahInList,
  ]);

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

  const handleCopyAyah = async (ayahItem: AyahItem) => {
    const ayahIndex = String(ayahItem.index);
    const reference = `${suraName} Suresi, ${ayahIndex}. Ayet`;
    const parts = [
      reference,
      ayahItem.text,
      ayahItem.transliteration ? `Okunuş: ${ayahItem.transliteration}` : "",
      ayahItem.translation ? `Meal: ${ayahItem.translation}` : "",
    ].filter(Boolean);

    try {
      await Clipboard.setStringAsync(parts.join("\n"));
      setCopiedAyahId(ayahIndex);
      setTimeout(() => setCopiedAyahId(null), 1800);
    } catch (error) {
      console.error("Ayet kopyalama hatası:", error);
    }
  };

  const goToNextSura = async () => {
    if (!nextSuraItem) return;

    setSearchQuery("");
    router.replace({
      pathname: "/screens/Quran/Sura/Sura",
      params: { index: String(nextSuraItem.index) },
    });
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
        contentContainerStyle={styles.listContent}
        initialNumToRender={15}
        maxToRenderPerBatch={10}
        windowSize={5}
        removeClippedSubviews={true}
        updateCellsBatchingPeriod={50}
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
                autoCorrect={false}
                autoCapitalize="none"
                placeholder="Ayet numarası, aralığı veya kelime ara..."
                placeholderTextColor={theme.text.level4}
                value={searchQuery}
                onChangeText={(text) => setSearchQuery(text)}
                style={{
                  color: theme.text.level1,
                  fontSize: 14,
                  fontWeight: "bold",
                  flex: 1,
                  paddingVertical: 8,
                  paddingLeft: 5,
                }}
              />
            </View>
            <View
              style={[
                styles.hifzPanel,
                {
                  backgroundColor: hiddenHifzAyahs.length
                    ? `${theme.warning}18`
                    : theme.ui.level2,
                  borderColor: hiddenHifzAyahs.length
                    ? theme.warning
                    : theme.ui.level3,
                },
              ]}
            >
              <View style={styles.hifzPanelHeader}>
                <View style={{ flex: 1 }}>
                  <Text
                    allowFontScaling={false}
                    style={[styles.hifzPanelTitle, { color: theme.text.level1 }]}
                  >
                    Hıfz modu
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={[styles.hifzPanelSub, { color: theme.text.level4 }]}
                  >
                    {hifzStats.memorizedCount}/{hifzStats.totalAyahCount} ayet
                  </Text>
                </View>
                <View style={styles.hifzHeaderActions}>
                  <TouchableOpacity
                    activeOpacity={0.82}
                    onPress={handleToggleAllHifzAyahs}
                    style={[
                      styles.hifzPrimaryButton,
                      {
                        backgroundColor: hasHiddenHifzAyahs
                          ? theme.success
                          : theme.warning,
                      },
                    ]}
                  >
                    <IconSymbol
                      family="Ionicons"
                      name={hasHiddenHifzAyahs ? "eye-outline" : "eye-off"}
                      size={17}
                      color={theme.ui.level1}
                    />
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.hifzPrimaryButtonText,
                        { color: theme.ui.level1 },
                      ]}
                    >
                      {hasHiddenHifzAyahs ? "Göster" : "Gizle"}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.82}
                    onPress={handleGoToNextHifzAyah}
                    disabled={!hifzStats.nextAyahIndex}
                    style={[
                      styles.hifzPrimaryButton,
                      {
                        backgroundColor: theme.ui.level3,
                        opacity: hifzStats.nextAyahIndex ? 1 : 0.45,
                      },
                    ]}
                  >
                    <IconSymbol
                      family="Ionicons"
                      name="locate-outline"
                      size={17}
                      color={theme.text.level2}
                    />
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.hifzPrimaryButtonText,
                        { color: theme.text.level2 },
                      ]}
                    >
                      {hifzStats.nextAyahIndex
                        ? `${hifzStats.nextAyahIndex}. ayet`
                        : "Tamam"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View
                style={[
                  styles.hifzProgressTrack,
                  { backgroundColor: theme.ui.level3 },
                ]}
              >
                <View
                  style={[
                    styles.hifzProgressFill,
                    {
                      backgroundColor: theme.success,
                      width: `${hifzStats.progress}%`,
                    },
                  ]}
                />
              </View>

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
              <Text
                allowFontScaling={false}
                style={[styles.bismillahText, { color: theme.accent }]}
              >
                {localSuraItem?.aya[0]?.bismillah}
              </Text>
            </View>
          </View>
        }
        renderItem={({ item }) => {
          // O(1) lookup kullanarak render maliyetini devasa ölçüde düşürüyoruz
          const itemIndexStr = String(item.index);
          const isFav = favoritedAyahIds.has(itemIndexStr);
          const isAyahMemorized = memorizedAyahIds.has(itemIndexStr);
          const isSajdah = sajdahAyahIds.has(`${index}-${itemIndexStr}`);

          const isBookmarked =
            quranState.lastMemorizeBookmark?.suraIndex === Number(index) &&
            String(quranState.lastMemorizeBookmark?.ayahIndex) === itemIndexStr;
          const isExpanded =
            settingsState.suraMealDisplay === "auto" ||
            expandedAyahs.includes(item.index.toString());
          const isCurrentAudioAyah =
            currentTrack?.suraIndex === Number(index) &&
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
          const shouldConcealAyah = hiddenHifzAyahs.includes(itemIndexStr);
          const isCopiedAyah = copiedAyahId === itemIndexStr;

          const ItemWrapper =
            settingsState.suraMealDisplay === "tap" ? TouchableOpacity : View;

          return (
            <ItemWrapper
              activeOpacity={0.85}
              onPress={
                settingsState.suraMealDisplay === "tap"
                  ? () => toggleExpand(item.index.toString())
                  : undefined
              }
              style={[
                styles.suraItem,
                {
                  borderBottomColor:
                    shouldConcealAyah
                      ? theme.warning + "55"
                      : isExpanded && settingsState.suraMealDisplay === "tap"
                        ? theme.accent + "60"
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
                    flexDirection: "column",
                    paddingHorizontal: 10,
                    gap: 12,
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
                      isFullyMemorized={isAyahMemorized}
                      theme={theme}
                      size="sm"
                    />

                    {/* YENİ: AYET EZBERLENDİ BUTONU */}
                    <TouchableOpacity
                      onPress={(event) => {
                        event.stopPropagation?.();
                        toggleAyahMemorized(Number(index), Number(item.index));
                      }}
                    >
                      <IconSymbol
                        family="MaterialCommunityIcons"
                        name={
                          isAyahMemorized
                            ? "check-circle"
                            : "checkbox-blank-circle-outline"
                        }
                        size={22}
                        color={
                          isAyahMemorized ? theme.success : theme.text.level4
                        }
                      />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={(event) => {
                        event.stopPropagation?.();
                        handleToggleFavorite(item);
                      }}
                    >
                      <IconSymbol
                        family="Ionicons"
                        name={isFav ? "heart" : "heart-outline"}
                        size={22}
                        color={isFav ? theme.error : theme.text.level4}
                      />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={(event) => {
                        event.stopPropagation?.();
                        handleCopyAyah(item);
                      }}
                    >
                      <IconSymbol
                        family="Ionicons"
                        name={isCopiedAyah ? "checkmark" : "copy-outline"}
                        size={21}
                        color={isCopiedAyah ? theme.success : theme.text.level4}
                      />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={(event) => {
                        event.stopPropagation?.();
                        setAiAyah({
                          arabicText: item.text,
                          translation: item.translation,
                          suraIndex: String(index),
                          ayahIndex: String(item.index),
                          suraName,
                        });
                      }}
                    >
                      <IconSymbol
                        family="Ionicons"
                        name="sparkles"
                        size={20}
                        color={theme.brand.purple}
                      />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={(event) => {
                        event.stopPropagation?.();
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

                    <TouchableOpacity
                      onPress={(event) => {
                        event.stopPropagation?.();
                        toggleHifzAyahVisibility(itemIndexStr);
                      }}
                    >
                      <IconSymbol
                        family="Ionicons"
                        name={
                          shouldConcealAyah
                            ? "eye-outline"
                            : "eye-off-outline"
                        }
                        size={22}
                        color={theme.warning}
                      />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={(event) => {
                        event.stopPropagation?.();
                        playAyah({
                          suraIndex: Number(index),
                          ayahIndex: Number(item.index),
                          origin: { screen: "sura" },
                        });
                      }}
                      disabled={isAudioLoading}
                      style={[
                        styles.audioButton,
                        {
                          backgroundColor: isCurrentAudioAyah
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
                            isCurrentAudioAyah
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
                          suraIndex: Number(index),
                          ayahIndex: Number(item.index),
                          text: item.translation,
                          origin: { screen: "sura" },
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
                  <View style={{ width: "100%" }}>
                    {shouldConcealAyah ? (
                      <View
                        style={[
                          styles.hifzHiddenAyah,
                          {
                            backgroundColor: theme.ui.level2,
                            borderColor: theme.ui.level4,
                          },
                        ]}
                      >
                        <IconSymbol
                          family="Ionicons"
                          name="eye-off-outline"
                          size={22}
                          color={theme.text.level4}
                        />
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.hifzHiddenText,
                            { color: theme.text.level4 },
                          ]}
                        >
                          Ayet gizli
                        </Text>
                      </View>
                    ) : (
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
                    )}
                  </View>
                </View>
                {!shouldConcealAyah && isExpanded && item.transliteration && (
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
                {!shouldConcealAyah && isExpanded && item.translation && (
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
            </ItemWrapper>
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
        ListFooterComponent={
          nextSuraItem ? (
            <View style={styles.footerContainer}>
              <TouchableOpacity
                activeOpacity={0.86}
                onPress={goToNextSura}
                style={[
                  styles.nextSuraButton,
                  {
                    backgroundColor: theme.ui.level2,
                    borderColor: theme.ui.level3,
                  },
                ]}
              >
                <View style={styles.nextSuraTextBlock}>
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.nextSuraEyebrow,
                      { color: theme.text.level4 },
                    ]}
                  >
                    Sonraki sure
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={[styles.nextSuraName, { color: theme.text.level1 }]}
                  >
                    {nextSuraItem.turkishName}
                  </Text>
                </View>
                <View
                  style={[
                    styles.nextSuraIcon,
                    { backgroundColor: theme.accent + "18" },
                  ]}
                >
                  <IconSymbol
                    family="Ionicons"
                    name="arrow-forward"
                    size={22}
                    color={theme.accent}
                  />
                </View>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.footerContainer}>
              <Text
                allowFontScaling={false}
                style={[styles.finalSuraText, { color: theme.text.level4 }]}
              >
                Son sureye ulaştınız.
              </Text>
            </View>
          )
        }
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

export default Sura;

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: 132,
  },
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
    width: "100%",
    minHeight: 42,
    paddingVertical: 8,
    borderRadius: 16,
    paddingHorizontal: 10,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 10,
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
  hifzPanel: {
    marginTop: 12,
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    gap: 10,
  },
  hifzPanelHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  hifzHeaderActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
  },
  hifzPanelTitle: {
    fontSize: 15,
    fontWeight: "800",
  },
  hifzPanelSub: {
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
  },
  hifzPrimaryButton: {
    minWidth: 78,
    height: 36,
    borderRadius: 18,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  hifzPrimaryButtonText: {
    fontSize: 12,
    fontWeight: "800",
  },
  hifzProgressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  hifzProgressFill: {
    height: "100%",
    borderRadius: 3,
  },
  hifzHiddenAyah: {
    minHeight: 92,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  hifzHiddenText: {
    fontSize: 13,
    fontWeight: "800",
  },
  footerContainer: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 28,
  },
  nextSuraButton: {
    minHeight: 74,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
  },
  nextSuraTextBlock: {
    flex: 1,
  },
  nextSuraEyebrow: {
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 4,
  },
  nextSuraName: {
    fontSize: 18,
    fontWeight: "800",
  },
  nextSuraIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  finalSuraText: {
    textAlign: "center",
    fontSize: 13,
    fontWeight: "700",
  },
});
