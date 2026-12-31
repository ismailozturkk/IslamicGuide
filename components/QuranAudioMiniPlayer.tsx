import IconSymbol from "@/components/IconSymbol";
import { useQuranAudioPlayer } from "@/context/QuranAudioPlayerContext";
import { useSettings } from "@/context/SettingsContext";
import { QURAN_AUDIO_RECITERS } from "@/data/quran-audio";
import { useTheme } from "@/hooks/useTheme";
import quranInfo from "@/json/quran/core/QuranInfo.json";
import { router, useLocalSearchParams, usePathname } from "expo-router";
import LottieView from "lottie-react-native";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Keyboard,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Büyük JSON dosyalarını uygulama açılışında (currentTrack === null iken) belleğe
// yüklememek için yalnızca mini oynatıcı aktif olduğunda tembel (lazy) yükle.
const getQuranCore = () => require("@/json/quran/core/Quran.json");
const getQuranPages = () => require("@/json/quran/core/QuranByPages.json") as any[];

type FollowAyah = {
  key: string;
  suraIndex: number;
  ayahIndex: number;
  label: string;
  arabic: string;
  translation: string;
  offset: number;
};

const getSuraInfo = (suraIndex: number) =>
  quranInfo.sura.find((sura) => Number(sura.index) === suraIndex);

const getRelativeAyahRef = (
  suraIndex: number,
  ayahIndex: number,
  offset: number,
) => {
  let nextSuraIndex = suraIndex;
  let nextAyahIndex = ayahIndex + offset;
  let sura = getSuraInfo(nextSuraIndex);

  while (sura && nextAyahIndex < 1 && nextSuraIndex > 1) {
    nextSuraIndex -= 1;
    sura = getSuraInfo(nextSuraIndex);
    nextAyahIndex += Number(sura?.verseCount ?? 0);
  }

  while (sura && nextAyahIndex > Number(sura.verseCount) && nextSuraIndex < 114) {
    nextAyahIndex -= Number(sura.verseCount);
    nextSuraIndex += 1;
    sura = getSuraInfo(nextSuraIndex);
  }

  if (!sura || nextAyahIndex < 1 || nextAyahIndex > Number(sura.verseCount)) {
    return null;
  }

  return { sura, suraIndex: nextSuraIndex, ayahIndex: nextAyahIndex };
};

const getArabicAyahText = (suraIndex: number, ayahIndex: number) => {
  const quran = getQuranCore();
  const sura = (quran as any).sura?.find(
    (item: any) => Number(item.index) === suraIndex,
  );
  const ayah = sura?.aya?.find((item: any) => Number(item.index) === ayahIndex);
  return ayah?.text ?? "";
};

const getTranslationSource = (translationId: string) => {
  if (translationId.includes("elmalili")) {
    return require("@/json/quran/translations/Elmalili_Hamdi_Yazir.json");
  }
  if (translationId.includes("saheeh")) {
    return require("@/json/quran/translations/Saheeh_International.json");
  }
  if (translationId.includes("yusuf")) {
    return require("@/json/quran/translations/Abdullah_Yusuf_Ali.json");
  }
  return require("@/json/quran/translations/Diyanet_isleri.json");
};

const getTranslationText = (
  translationId: string,
  suraIndex: number,
  ayahIndex: number,
) => {
  const source = getTranslationSource(translationId) as any;
  const sura = source.quran?.sura?.find(
    (item: any) => Number(item._index) === suraIndex,
  );
  const ayah = sura?.aya?.find((item: any) => Number(item._index) === ayahIndex);
  return ayah?._text ?? "";
};

const TAB_ROUTES = new Set([
  "/MainScreen",
  "/Quran",
  "/ToolsScreen",
  "/SettingScreen",
  "/ProfilScreen",
  "/",
]);

const QuranAudioMiniPlayer = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {
    currentTrack,
    status,
    rate,
    togglePlayback,
    playNext,
    playPrevious,
    closePlayer,
    cycleRate,
    requestFocusCurrentTrack,
  } = useQuranAudioPlayer();
  const { settingsState, updateSetting } = useSettings();
  const pathname = usePathname();
  const params = useLocalSearchParams<{ index?: string; cuzNo?: string }>();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [isCompact, setIsCompact] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isFollowOpen, setIsFollowOpen] = useState(false);
  const [isFollowPanelMounted, setIsFollowPanelMounted] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const show = () => setKeyboardVisible(true);
    const hide = () => setKeyboardVisible(false);
    const subs = [
      Keyboard.addListener("keyboardDidShow", show),
      Keyboard.addListener("keyboardDidHide", hide),
    ];
    if (Platform.OS === "ios") {
      subs.push(
        Keyboard.addListener("keyboardWillShow", show),
        Keyboard.addListener("keyboardWillHide", hide),
      );
    }
    return () => subs.forEach((s) => s.remove());
  }, []);
  const compactAnim = useRef(new Animated.Value(0)).current;
  const settingsAnim = useRef(new Animated.Value(0)).current;
  const followModalAnim = useRef(new Animated.Value(0)).current;
  const followAnim = useRef(new Animated.Value(1)).current;
  const dragY = useRef(new Animated.Value(0)).current;
  const dismissAnim = useRef(new Animated.Value(0)).current;
  const audioLottieRef = useRef<LottieView>(null);
  const isDismissingRef = useRef(false);
  const followDismissedRef = useRef(false);
  const activeSuraIndex = currentTrack?.suraIndex;
  const activeAyahIndex = currentTrack?.ayahIndex;
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_event, gestureState) =>
        Math.abs(gestureState.dy) > 8 &&
        gestureState.dy > Math.abs(gestureState.dx),
      onPanResponderMove: (_event, gestureState) => {
        const nextY = Math.max(0, gestureState.dy);
        dragY.setValue(nextY);

        if (!isDismissingRef.current && nextY > 115) {
          isDismissingRef.current = true;
          Animated.parallel([
            Animated.timing(dragY, {
              toValue: 150,
              duration: 130,
              useNativeDriver: false,
            }),
            Animated.timing(dismissAnim, {
              toValue: 1,
              duration: 130,
              useNativeDriver: false,
            }),
          ]).start(() => {
            closePlayer();
            setIsSettingsOpen(false);
            setIsFollowOpen(false);
          });
        }
      },
      onPanResponderRelease: (_event, gestureState) => {
        if (isDismissingRef.current) return;

        if (gestureState.dy > 70 || gestureState.vy > 1.1) {
          isDismissingRef.current = true;
          Animated.parallel([
            Animated.timing(dragY, {
              toValue: 130,
              duration: 180,
              useNativeDriver: false,
            }),
            Animated.timing(dismissAnim, {
              toValue: 1,
              duration: 180,
              useNativeDriver: false,
            }),
          ]).start(() => {
            closePlayer();
            setIsSettingsOpen(false);
            setIsFollowOpen(false);
          });
          return;
        }

        Animated.spring(dragY, {
          toValue: 0,
          useNativeDriver: false,
          tension: 140,
          friction: 12,
        }).start();
      },
      onPanResponderTerminate: () => {
        if (isDismissingRef.current) return;

        Animated.spring(dragY, {
          toValue: 0,
          useNativeDriver: false,
          tension: 140,
          friction: 12,
        }).start();
      },
    }),
  ).current;

  useEffect(() => {
    if (currentTrack) {
      isDismissingRef.current = false;
      dragY.setValue(0);
      dismissAnim.setValue(0);
    }
  }, [currentTrack, dismissAnim, dragY]);

  useEffect(() => {
    Animated.spring(compactAnim, {
      toValue: isCompact ? 1 : 0,
      useNativeDriver: false,
      tension: 120,
      friction: 14,
    }).start();
  }, [compactAnim, isCompact]);

  useEffect(() => {
    Animated.spring(settingsAnim, {
      toValue: isSettingsOpen && !isCompact ? 1 : 0,
      useNativeDriver: false,
      tension: 130,
      friction: 14,
    }).start();
  }, [isCompact, isSettingsOpen, settingsAnim]);

  useEffect(() => {
    if (currentTrack && settingsState.quranAudioFollowMode && !followDismissedRef.current) {
      setIsFollowOpen(true);
    }
    if (!currentTrack || !settingsState.quranAudioFollowMode) {
      setIsFollowOpen(false);
      followDismissedRef.current = false;
    }
  }, [currentTrack, settingsState.quranAudioFollowMode]);

  useEffect(() => {
    if (status === "playing" || status === "loading") {
      audioLottieRef.current?.play();
    } else {
      audioLottieRef.current?.pause();
    }
  }, [status]);

  useEffect(() => {
    if (!activeSuraIndex || !activeAyahIndex) return;
    followAnim.setValue(0);
    Animated.timing(followAnim, {
      toValue: 1,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [
    activeSuraIndex,
    activeAyahIndex,
    followAnim,
  ]);

  const followAyahs = useMemo<FollowAyah[]>(() => {
    if (!currentTrack) return [];

    const offsets = [
      ...Array.from(
        { length: settingsState.quranAudioFollowBeforeCount },
        (_item, index) => index - settingsState.quranAudioFollowBeforeCount,
      ),
      0,
      ...Array.from(
        { length: settingsState.quranAudioFollowAfterCount },
        (_item, index) => index + 1,
      ),
    ];

    return offsets
      .map((offset) => {
        const ref = getRelativeAyahRef(
          currentTrack.suraIndex,
          currentTrack.ayahIndex,
          offset,
        );
        if (!ref) return null;

        const arabic = getArabicAyahText(ref.suraIndex, ref.ayahIndex);
        if (!arabic) return null;

        return {
          key: `${ref.suraIndex}:${ref.ayahIndex}`,
          suraIndex: ref.suraIndex,
          ayahIndex: ref.ayahIndex,
          label: `${ref.sura.turkishName} ${ref.ayahIndex}`,
          arabic,
          translation: getTranslationText(
            settingsState.quranTranslation,
            ref.suraIndex,
            ref.ayahIndex,
          ),
          offset,
        };
      })
      .filter(Boolean) as FollowAyah[];
  }, [
    currentTrack,
    settingsState.quranAudioFollowAfterCount,
    settingsState.quranAudioFollowBeforeCount,
    settingsState.quranTranslation,
  ]);

  const shouldShowFollowPanel =
    isFollowOpen &&
    !isCompact &&
    settingsState.quranAudioFollowMode &&
    followAyahs.length > 0;

  useEffect(() => {
    if (shouldShowFollowPanel) {
      setIsFollowPanelMounted(true);
    }

    Animated.timing(followModalAnim, {
      toValue: shouldShowFollowPanel ? 1 : 0,
      duration: shouldShowFollowPanel ? 240 : 180,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && !shouldShowFollowPanel) {
        setIsFollowPanelMounted(false);
      }
    });
  }, [followModalAnim, shouldShowFollowPanel]);

  if (!currentTrack || keyboardVisible) return null;

  const isOnTabScreen =
    TAB_ROUTES.has(pathname) || pathname.startsWith("/(tabs)");
  const dynamicBottom = isOnTabScreen
    ? Math.max(16, insets.bottom + 10) + 58 + 12
    : Math.max(20, insets.bottom + 14);

  const expandedWidth = Math.max(windowWidth - 40, 300);
  const playerWidth = compactAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [expandedWidth, 58],
  });
  const contentOpacity = compactAnim.interpolate({
    inputRange: [0, 0.55, 1],
    outputRange: [1, 0, 0],
  });
  const settingsTranslateY = settingsAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [16, 0],
  });
  const settingsMaxHeight = settingsAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 220],
  });
  const dragScale = dragY.interpolate({
    inputRange: [0, 130],
    outputRange: [1, 0.74],
    extrapolate: "clamp",
  });
  const dismissOpacity = dismissAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });

  const findMushafPageForTrack = () => {
    const suraInfo = quranInfo.sura.find(
      (sura) => sura.index === currentTrack.suraIndex,
    );
    if (!suraInfo) return currentTrack.origin?.screen === "mushaf"
      ? currentTrack.origin.pageIndex
      : 1;

    const quranPages = getQuranPages();
    const page = quranPages.find((pageItem) => {
      const versesBySura = pageItem.verses_by_sura as unknown as Record<
        string,
        { index: number; text: string }[] | undefined
      >;
      const verses = versesBySura[suraInfo.arabicName];
      return verses?.some(
        (ayah) => Number(ayah.index) === currentTrack.ayahIndex,
      );
    });

    return page?.page_index ??
      (currentTrack.origin?.screen === "mushaf"
        ? currentTrack.origin.pageIndex
        : 1);
  };

  const focusCurrentAyah = () => {
    requestFocusCurrentTrack();
    const origin = currentTrack.origin;
    const isCurrentSuraScreen =
      pathname === "/screens/Quran/Sura/Sura" &&
      String(params.index) === String(currentTrack.suraIndex);
    const isCurrentJuzScreen =
      pathname === "/screens/Quran/Juz/Juz" &&
      origin?.screen === "juz" &&
      Number(params.cuzNo) === origin.cuzNo;
    const isCurrentMushafScreen =
      pathname === "/screens/Quran/Mushaf/FullMushaf" &&
      origin?.screen === "mushaf";

    if (
      (origin?.screen === "sura" && isCurrentSuraScreen) ||
      isCurrentJuzScreen ||
      isCurrentMushafScreen
    ) {
      return;
    }

    if (origin?.screen === "juz") {
      router.push({
        pathname: "/screens/Quran/Juz/Juz",
        params: {
          cuzNo: String(origin.cuzNo),
          targetSura: String(currentTrack.suraIndex),
          targetAyah: String(currentTrack.ayahIndex),
        },
      });
      return;
    }

    if (origin?.screen === "mushaf") {
      router.push({
        pathname: "/screens/Quran/Mushaf/FullMushaf",
        params: {
          targetPage: String(findMushafPageForTrack()),
        },
      });
      return;
    }

    router.push({
      pathname: "/screens/Quran/Sura/Sura",
      params: {
        index: String(currentTrack.suraIndex),
        targetAyah: String(currentTrack.ayahIndex),
      },
    });
  };

  const sourceLabel =
    currentTrack.source === "translation" ? "Meal" : "Tilavet";
  const getReciterShortLabel = (label: string) => {
    if (label.includes("Alafasy")) return "Alafasy";
    if (label.includes("Sudais")) return "Sudais";
    if (label.includes("Husary")) return "Husary";
    if (label.includes("Shaatree")) return "Shaatree";
    if (label.includes("Ayyoub")) return "Ayyoub";
    return label;
  };

  return (
    <View pointerEvents="box-none" style={[styles.overlay, { bottom: dynamicBottom }]}>
      <Animated.View
        pointerEvents={isSettingsOpen && !isCompact ? "auto" : "none"}
        style={[
          styles.settingsPanel,
          {
            width: expandedWidth,
            maxHeight: settingsMaxHeight,
            opacity: settingsAnim,
            transform: [{ translateY: settingsTranslateY }],
            backgroundColor: theme.ui.level2,
            borderColor: theme.ui.level3,
            shadowColor: "#000",
          },
        ]}
      >
        <View style={styles.settingsHeader}>
          <Text
            allowFontScaling={false}
            style={[styles.settingsTitle, { color: theme.text.level1 }]}
          >
            Ses ayarları
          </Text>
          <TouchableOpacity
            onPress={(event) => {
              event.stopPropagation?.();
              cycleRate();
            }}
            style={[
              styles.settingChip,
              {
                backgroundColor: theme.accent + "18",
                borderColor: theme.accent + "55",
              },
            ]}
            activeOpacity={0.75}
          >
            <IconSymbol
              family="Feather"
              name="zap"
              size={13}
              color={theme.accent}
            />
            <Text
              allowFontScaling={false}
              style={[styles.settingChipText, { color: theme.accent }]}
            >
              {rate}x
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.reciterRow}>
          {QURAN_AUDIO_RECITERS.map((reciter) => {
            const isSelected =
              settingsState.quranAudioReciter === reciter.id;

            return (
              <TouchableOpacity
                key={reciter.id}
                onPress={(event) => {
                  event.stopPropagation?.();
                  updateSetting("quranAudioReciter", reciter.id);
                }}
                style={[
                  styles.reciterChip,
                  {
                    backgroundColor: isSelected
                      ? theme.accent + "18"
                      : theme.ui.level3,
                    borderColor: isSelected
                      ? theme.accent + "55"
                      : theme.ui.level4,
                  },
                ]}
                activeOpacity={0.78}
              >
                <Text
                  allowFontScaling={false}
                  numberOfLines={1}
                  style={[
                    styles.reciterChipText,
                    {
                      color: isSelected ? theme.accent : theme.text.level3,
                    },
                  ]}
                >
                  {getReciterShortLabel(reciter.label)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.settingsRow}>
          <TouchableOpacity
            onPress={(event) => {
              event.stopPropagation?.();
              updateSetting(
                "quranAudioFocusAyah",
                !settingsState.quranAudioFocusAyah,
              );
            }}
            style={[
              styles.miniToggle,
              {
                backgroundColor: settingsState.quranAudioFocusAyah
                  ? theme.success + "18"
                  : theme.ui.level3,
                borderColor: settingsState.quranAudioFocusAyah
                  ? theme.success + "55"
                  : theme.ui.level4,
              },
            ]}
            activeOpacity={0.78}
          >
            <IconSymbol
              family="Feather"
              name="target"
              size={14}
              color={
                settingsState.quranAudioFocusAyah
                  ? theme.success
                  : theme.text.level4
              }
            />
            <Text
              allowFontScaling={false}
              style={[
                styles.miniToggleText,
                {
                  color: settingsState.quranAudioFocusAyah
                    ? theme.success
                    : theme.text.level3,
                },
              ]}
            >
              Oto odak
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={(event) => {
              event.stopPropagation?.();
              updateSetting(
                "quranAudioContinuous",
                !settingsState.quranAudioContinuous,
              );
            }}
            style={[
              styles.miniToggle,
              {
                backgroundColor: settingsState.quranAudioContinuous
                  ? theme.success + "18"
                  : theme.ui.level3,
                borderColor: settingsState.quranAudioContinuous
                  ? theme.success + "55"
                  : theme.ui.level4,
              },
            ]}
            activeOpacity={0.78}
          >
            <IconSymbol
              family="Feather"
              name="repeat"
              size={14}
              color={
                settingsState.quranAudioContinuous
                  ? theme.success
                  : theme.text.level4
              }
            />
            <Text
              allowFontScaling={false}
              style={[
                styles.miniToggleText,
                {
                  color: settingsState.quranAudioContinuous
                    ? theme.success
                    : theme.text.level3,
                },
              ]}
            >
              Sırayla oku
            </Text>
          </TouchableOpacity>

        </View>

        <View style={[styles.settingsRow, styles.settingsRowSpaced]}>
          <TouchableOpacity
            onPress={(event) => {
              event.stopPropagation?.();
              const next = !settingsState.quranAudioFollowMode;
              updateSetting("quranAudioFollowMode", next);
              followDismissedRef.current = false;
              setIsFollowOpen(next);
            }}
            style={[
              styles.miniToggle,
              {
                backgroundColor: settingsState.quranAudioFollowMode
                  ? theme.accent + "18"
                  : theme.ui.level3,
                borderColor: settingsState.quranAudioFollowMode
                  ? theme.accent + "55"
                  : theme.ui.level4,
              },
            ]}
            activeOpacity={0.78}
          >
            <IconSymbol
              family="Feather"
              name="activity"
              size={14}
              color={
                settingsState.quranAudioFollowMode
                  ? theme.accent
                  : theme.text.level4
              }
            />
            <Text
              allowFontScaling={false}
              style={[
                styles.miniToggleText,
                {
                  color: settingsState.quranAudioFollowMode
                    ? theme.accent
                    : theme.text.level3,
                },
              ]}
            >
              Takip
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={(event) => {
              event.stopPropagation?.();
              updateSetting(
                "quranAudioFollowMeal",
                !settingsState.quranAudioFollowMeal,
              );
            }}
            style={[
              styles.miniToggle,
              {
                backgroundColor: settingsState.quranAudioFollowMeal
                  ? theme.accent + "18"
                  : theme.ui.level3,
                borderColor: settingsState.quranAudioFollowMeal
                  ? theme.accent + "55"
                  : theme.ui.level4,
              },
            ]}
            activeOpacity={0.78}
          >
            <IconSymbol
              family="MaterialCommunityIcons"
              name="book-open-variant"
              size={14}
              color={
                settingsState.quranAudioFollowMeal
                  ? theme.accent
                  : theme.text.level4
              }
            />
            <Text
              allowFontScaling={false}
              style={[
                styles.miniToggleText,
                {
                  color: settingsState.quranAudioFollowMeal
                    ? theme.accent
                    : theme.text.level3,
                },
              ]}
            >
              Meal
            </Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      {isFollowPanelMounted && followAyahs.length > 0 && (
          <Animated.View
            pointerEvents={shouldShowFollowPanel ? "auto" : "none"}
            style={[
              styles.followModalSheet,
              {
                width: expandedWidth,
                maxHeight: Math.max(windowHeight * 0.62, 340),
                backgroundColor: theme.ui.level2,
                borderColor: theme.ui.level3,
                opacity: followModalAnim,
                transform: [
                  {
                    translateY: followModalAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [28, 0],
                    }),
                  },
                  {
                    scale: followModalAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.96, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <ScrollView
              style={styles.followScroll}
              contentContainerStyle={styles.followScrollContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.followHeader}>
                <View style={styles.followHeaderTextBlock}>
                  <Text
                    allowFontScaling={false}
                    style={[styles.followEyebrow, { color: theme.accent }]}
                  >
                    TAKİP MODU
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={[styles.followTitle, { color: theme.text.level1 }]}
                  >
                    {currentTrack.suraName} · {currentTrack.ayahIndex}. ayet
                  </Text>
                </View>
                <View style={styles.followHeaderActions}>
                  <View
                    style={[
                      styles.livePill,
                      { backgroundColor: theme.success + "18" },
                    ]}
                  >
                    <View
                      style={[
                        styles.liveDot,
                        {
                          backgroundColor:
                            status === "playing"
                              ? theme.success
                              : theme.warning,
                        },
                      ]}
                    />
                    <Text
                      allowFontScaling={false}
                      style={[styles.liveText, { color: theme.success }]}
                    >
                      {status === "playing" ? "Canlı" : "Hazır"}
                    </Text>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => {
                      followDismissedRef.current = true;
                      setIsFollowOpen(false);
                    }}
                    style={[
                      styles.followCloseButton,
                      { backgroundColor: theme.ui.level3 },
                    ]}
                  >
                    <IconSymbol
                      family="Ionicons"
                      name="close"
                      size={16}
                      color={theme.text.level3}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <Animated.View
                style={{
                  opacity: followAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.72, 1],
                  }),
                  transform: [
                    {
                      translateY: followAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-14, 0],
                      }),
                    },
                  ],
                }}
              >
              <View style={styles.followArabicList}>
                {followAyahs.map((item) => {
                  const isActive = item.offset === 0;
                  return (
                    <View
                      key={`arabic-${item.key}`}
                      style={[
                        styles.followArabicRow,
                        {
                          backgroundColor: isActive
                            ? theme.accent + "16"
                            : "transparent",
                          borderColor: isActive
                            ? theme.accent + "35"
                            : "transparent",
                        },
                      ]}
                    >
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.followRef,
                          {
                            color: isActive ? theme.accent : theme.text.level4,
                          },
                        ]}
                      >
                        {item.label}
                      </Text>
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.followArabicText,
                          {
                            color: isActive
                              ? theme.text.level1
                              : theme.text.level3,
                            opacity: isActive ? 1 : 0.72,
                            fontSize: isActive ? 20 : 16,
                          },
                        ]}
                      >
                        {item.arabic}
                      </Text>
                    </View>
                  );
                })}
              </View>

              {settingsState.quranAudioFollowMeal && (
                <View
                  style={[
                    styles.followMealBox,
                    {
                      backgroundColor: theme.ui.level1,
                      borderColor: theme.ui.level3,
                    },
                  ]}
                >
                  <Text
                    allowFontScaling={false}
                    style={[styles.mealTitle, { color: theme.text.level4 }]}
                  >
                    Meal akışı
                  </Text>
                  {followAyahs.map((item) => {
                    const isActive = item.offset === 0;
                    return (
                      <View
                        key={`meal-${item.key}`}
                        style={[
                          styles.mealRow,
                          {
                            backgroundColor: isActive
                              ? theme.accent + "18"
                              : "transparent",
                            borderRadius: 10,
                            overflow: "hidden",
                          },
                        ]}
                      >
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.mealRef,
                            {
                              color: isActive
                                ? theme.accent
                                : theme.text.level4,
                            },
                          ]}
                        >
                          {item.ayahIndex}
                        </Text>
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.mealText,
                            {
                              color: isActive
                                ? theme.text.level1
                                : theme.text.level3,
                              fontWeight: isActive ? "800" : "600",
                            },
                          ]}
                        >
                          {item.translation || "Meal bulunamadı."}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}
              </Animated.View>
            </ScrollView>
          </Animated.View>
        )}

      <Animated.View
        style={[
          styles.container,
          {
            width: playerWidth,
            backgroundColor: theme.ui.level2,
            borderColor: theme.ui.level3,
            shadowColor: "#000",
            opacity: dismissOpacity,
            transform: [{ translateY: dragY }, { scale: dragScale }],
          },
        ]}
        {...panResponder.panHandlers}
      >
        <Pressable onPress={focusCurrentAyah} style={styles.pressableContent}>
          <View style={styles.leading}>
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={(event) => {
                event.stopPropagation?.();
                setIsCompact((prev) => !prev);
              }}
              style={[styles.artwork, { backgroundColor: theme.accent + "18" }]}
            >
              <LottieView
                ref={audioLottieRef}
                loop
                speed={
                  status === "playing" ? 1 : status === "loading" ? 1.2 : 0.65
                }
                source={require("../lottie/audioIndicator.json")}
                style={styles.audioLottie}
              />
            </TouchableOpacity>
            <Animated.View
              pointerEvents={isCompact ? "none" : "auto"}
              style={[styles.titleBlock, { opacity: contentOpacity }]}
            >
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                style={[styles.title, { color: theme.text.level1 }]}
              >
                {currentTrack.suraName}
              </Text>
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                style={[styles.subtitle, { color: theme.text.level4 }]}
              >
                {sourceLabel} · {currentTrack.suraIndex}. sure ·{" "}
                {currentTrack.ayahIndex}. ayet
              </Text>
            </Animated.View>
          </View>

          <Animated.View
            pointerEvents={isCompact ? "none" : "auto"}
            style={[styles.controls, { opacity: contentOpacity }]}
          >
            <TouchableOpacity
              onPress={(event) => {
                event.stopPropagation?.();
                playPrevious();
              }}
              style={styles.iconButton}
              activeOpacity={0.75}
              disabled={status === "loading"}
            >
              <IconSymbol
                family="Ionicons"
                name="play-skip-back"
                size={19}
                color={status === "loading" ? theme.text.level5 : theme.text.level3}
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={(event) => {
                event.stopPropagation?.();
                togglePlayback();
              }}
              style={[styles.playButton, { backgroundColor: theme.accent }]}
              activeOpacity={0.8}
              disabled={status === "loading"}
            >
              <IconSymbol
                family="Ionicons"
                name={status === "playing" ? "pause" : "play"}
                size={18}
                color="#fff"
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={(event) => {
                event.stopPropagation?.();
                playNext();
              }}
              style={styles.iconButton}
              activeOpacity={0.75}
              disabled={status === "loading"}
            >
              <IconSymbol
                family="Ionicons"
                name="play-skip-forward"
                size={19}
                color={status === "loading" ? theme.text.level5 : theme.text.level3}
              />
            </TouchableOpacity>

            <View style={styles.quickControlGroup}>
              <TouchableOpacity
                onPress={(event) => {
                  event.stopPropagation?.();
                  setIsSettingsOpen((prev) => {
                    return !prev;
                  });
                }}
                style={[
                  styles.quickControlButton,
                  {
                    backgroundColor: isSettingsOpen
                      ? theme.accent + "18"
                      : theme.ui.level3,
                    borderColor: isSettingsOpen
                      ? theme.accent + "55"
                      : theme.ui.level4,
                  },
                ]}
                activeOpacity={0.75}
              >
                <IconSymbol
                  family="Ionicons"
                  name={isSettingsOpen ? "options" : "options-outline"}
                  size={17}
                  color={isSettingsOpen ? theme.accent : theme.text.level4}
                />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={(event) => {
                  event.stopPropagation?.();
                  const next = !settingsState.quranAudioFollowMode;
                  updateSetting("quranAudioFollowMode", next);
                  followDismissedRef.current = false;
                  setIsFollowOpen(next);
                }}
                style={[
                  styles.quickControlButton,
                  {
                    backgroundColor: settingsState.quranAudioFollowMode
                      ? theme.accent + "18"
                      : theme.ui.level3,
                    borderColor: settingsState.quranAudioFollowMode
                      ? theme.accent + "55"
                      : theme.ui.level4,
                  },
                ]}
                activeOpacity={0.75}
              >
                <IconSymbol
                  family="Feather"
                  name="activity"
                  size={16}
                  color={
                    settingsState.quranAudioFollowMode
                      ? theme.accent
                      : theme.text.level4
                  }
                />
              </TouchableOpacity>
            </View>
          </Animated.View>
        </Pressable>
      </Animated.View>
    </View>
  );
};

export default QuranAudioMiniPlayer;

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    left: 20,
    bottom: 92,
    zIndex: 600,
    elevation: 600,
  },
  settingsPanel: {
    marginBottom: 8,
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
    paddingHorizontal: 12,
    paddingVertical: 10,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 10,
  },
  settingsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 10,
  },
  settingsTitle: {
    fontSize: 12,
    fontWeight: "800",
  },
  settingChip: {
    minWidth: 58,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 9,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  settingChipText: {
    fontSize: 11,
    fontWeight: "900",
  },
  settingsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  settingsRowSpaced: {
    marginTop: 8,
  },
  reciterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 10,
  },
  reciterChip: {
    minWidth: 58,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  reciterChipText: {
    fontSize: 10,
    fontWeight: "800",
  },
  miniToggle: {
    flex: 1,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  miniToggleText: {
    fontSize: 11,
    fontWeight: "800",
  },
  followModalSheet: {
    marginBottom: 8,
    borderRadius: 22,
    borderWidth: 1,
    padding: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.24,
    shadowRadius: 18,
    elevation: 16,
  },
  followScroll: {
    width: "100%",
  },
  followScrollContent: {
    paddingBottom: 2,
  },
  followHeaderActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  followCloseButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  followPanel: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 10,
  },
  followHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 8,
  },
  followHeaderTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  followEyebrow: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0,
  },
  followTitle: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: "900",
  },
  livePill: {
    height: 24,
    borderRadius: 12,
    paddingHorizontal: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveText: {
    fontSize: 10,
    fontWeight: "900",
  },
  followArabicList: {
    gap: 5,
  },
  followArabicRow: {
    minHeight: 42,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  followRef: {
    fontSize: 9,
    fontWeight: "900",
    marginBottom: 2,
  },
  followArabicText: {
    textAlign: "right",
    writingDirection: "rtl",
    fontWeight: "800",
    lineHeight: 28,
  },
  followMealBox: {
    marginTop: 9,
    borderRadius: 14,
    borderWidth: 1,
    padding: 8,
    gap: 4,
  },
  mealTitle: {
    fontSize: 9,
    fontWeight: "900",
    marginBottom: 2,
  },
  mealRow: {
    minHeight: 30,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 5,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 7,
  },
  mealRef: {
    width: 22,
    fontSize: 10,
    fontWeight: "900",
    paddingTop: 1,
  },
  mealText: {
    flex: 1,
    minWidth: 0,
    fontSize: 11,
    lineHeight: 16,
  },
  container: {
    //minHeight: 60,
    borderRadius: 24,
    borderWidth: 1,
    overflow: "hidden",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.24,
    shadowRadius: 14,
    elevation: 12,
  },
  pressableContent: {
    //minHeight: 50,
    paddingVertical: 4,
    paddingLeft: 4,
    paddingRight: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  leading: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  artwork: {
    width: 48,
    height: 48,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  audioLottie: {
    width: 48,
    height: 48,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 14,
    fontWeight: "800",
  },
  subtitle: {
    marginTop: 3,
    fontSize: 11,
    fontWeight: "600",
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  iconButton: {
    width: 30,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  quickControlGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginLeft: 1,
  },
  quickControlButton: {
    width: 30,
    height: 34,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  playButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
});
