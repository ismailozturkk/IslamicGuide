import IconSymbol from "@/components/IconSymbol";
import TabScrollMarker from "@/components/navigation/TabScrollMarker";
import RamadanPattern from "@/components/RamadanPattern";
import { QURAN_AUDIO_RECITERS } from "@/data/quran-audio";
import { useQuran } from "@/context/QuranContext";
import { useSettings } from "@/context/SettingsContext";
import { useTabBarScrollSync } from "@/hooks/useTabBarScrollSync";
import { useTheme } from "@/hooks/useTheme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { QuranSettingsModal } from "@/components/QuranSettingsModal";

/* ─── Inspiring Verses Dataset ──────────────────────────────────── */

const INSPIRING_VERSES = [
  {
    text: "Şüphesiz her zorlukla beraber bir kolaylık vardır.",
    surah: "İnşirah Suresi, 5. Ayet",
  },
  {
    text: "Rabbin seni terk etmedi ve sana darılmadı da.",
    surah: "Duha Suresi, 3. Ayet",
  },
  {
    text: "Ben yalnızca hüznümü ve kederimi Allah'a arz ederim.",
    surah: "Yusuf Suresi, 86. Ayet",
  },
  {
    text: "Allah, hiç kimseye gücünün yettiğinden fazlasını yüklemez.",
    surah: "Bakara Suresi, 286. Ayet",
  },
  {
    text: "Şüphesiz Allah, tevekkül edenleri sever.",
    surah: "Âl-i İmrân Suresi, 159. Ayet",
  },
  {
    text: "Sabret! Şüphesiz Allah’ın vaadi haktır.",
    surah: "Rûm Suresi, 60. Ayet",
  },
];

const QURAN_TRANSLATION_LABELS: Record<string, string> = {
  "offline.diyanet": "Diyanet",
  "offline.elmalili": "Elmalılı",
  "offline.saheeh": "Saheeh",
  "offline.yusufali": "Yusuf Ali",
  "tr.diyanet": "Diyanet",
  "en.sahih": "Sahih Int.",
  "en.yusufali": "Yusuf Ali",
  "tr.transliteration": "Transliterasyon",
};

const TOTAL_QURAN_AYAHS = 6236;

/* ─── Main Component ────────────────────────────────────────────── */

const Quran = () => {
  const theme = useTheme();
  const { onScroll, contentBottom } = useTabBarScrollSync();
  const { savedPage, quranState } = useQuran();
  const { settingsState } = useSettings();

  // Elif-Ba Progress Local States
  const [elifbaLettersCount, setElifbaLettersCount] = useState(0);
  const [elifbaLessonsCount, setElifbaLessonsCount] = useState(0);
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);

  // useFocusEffect pulls latest AsyncStorage data when navigating to Quran tab
  useFocusEffect(
    useCallback(() => {
      const fetchElifBaProgress = async () => {
        try {
          const lettersStr = await AsyncStorage.getItem("elifba_learned_letters");
          const lessonsStr = await AsyncStorage.getItem("elifba_completed_lessons");
          
          if (lettersStr) {
            setElifbaLettersCount(JSON.parse(lettersStr).length);
          } else {
            setElifbaLettersCount(0);
          }
          
          if (lessonsStr) {
            setElifbaLessonsCount(JSON.parse(lessonsStr).length);
          } else {
            setElifbaLessonsCount(0);
          }
        } catch (error) {
          console.warn("Quran.tsx: Elif-Ba progress load error:", error);
        }
      };
      fetchElifBaProgress();
    }, [])
  );

  // Dynamic Verse of the Day selection
  const verseOfTheDay = useMemo(() => {
    const day = new Date().getDate();
    const index = day % INSPIRING_VERSES.length;
    return INSPIRING_VERSES[index];
  }, []);

  // Dynamically calculate total completed memorized ayahs
  const totalMemorizedAyahs = useMemo(() => {
    return Object.values(quranState.memorizedAyahs || {}).reduce(
      (acc, curr) => acc + (curr?.length || 0),
      0
    );
  }, [quranState.memorizedAyahs]);

  // Derived progress values
  const quranProgressPercent = savedPage ? Math.round((savedPage / 604) * 100) : 0;
  
  const completedJuzs = quranState.readJuzList?.length || 0;
  const juzProgressPercent = Math.round((completedJuzs / 30) * 100);
  const memorizedAyahProgressPercent = Math.min(
    100,
    Math.round((totalMemorizedAyahs / TOTAL_QURAN_AYAHS) * 100),
  );

  const totalElifbaSteps = elifbaLettersCount + elifbaLessonsCount;
  const elifbaProgressPercent = Math.min(100, Math.round((totalElifbaSteps / 34) * 100));
  const selectedReciter =
    QURAN_AUDIO_RECITERS.find(
      (reciter) => reciter.id === settingsState.quranAudioReciter,
    ) ?? QURAN_AUDIO_RECITERS[0];
  const selectedTranslationLabel =
    QURAN_TRANSLATION_LABELS[settingsState.quranTranslation] ?? "Diyanet";
  const mealDisplayLabel =
    settingsState.suraMealDisplay === "auto" &&
    settingsState.juzMealDisplay === "auto"
      ? "Meal otomatik"
      : settingsState.suraMealDisplay === "tap" &&
          settingsState.juzMealDisplay === "tap"
        ? "Meal dokununca"
        : `Sure ${settingsState.suraMealDisplay === "auto" ? "oto" : "dokun"} · Cüz ${
            settingsState.juzMealDisplay === "auto" ? "oto" : "dokun"
          }`;
  const audioModeLabel = settingsState.quranAudioContinuous
    ? "Sırayla oku"
    : "Tek ayet";
  const followModeLabel = settingsState.quranAudioFollowMode
    ? `Takip ${settingsState.quranAudioFollowBeforeCount}/${settingsState.quranAudioFollowAfterCount}`
    : "Takip kapalı";

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.ui.level1 }]}>
      <RamadanPattern opacity={0.25} />
      
      <TabScrollMarker>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContainer, { paddingBottom: Math.max(110, contentBottom) }]}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        {/* Title */}
        <View style={styles.titleContainer}>
          <View style={styles.titleRow}>
            <View style={styles.titleTextBlock}>
              <Text style={[styles.titleText, { color: theme.text.level1 }]}>
                {"Kur'an-ı Kerim"}
              </Text>
              <Text style={[styles.subtitleText, { color: theme.text.level3 }]}>
                Oku, Keşfet, Ezberle ve Geliş
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setSettingsModalVisible(true)}
              style={[
                styles.settingsButton,
                {
                  backgroundColor: theme.ui.level2,
                  borderColor: theme.ui.level4,
                },
              ]}
            >
              <IconSymbol
                family="Ionicons"
                name="settings-outline"
                size={20}
                color={theme.accent}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Premium Dashboard & Günün Ayeti Card */}
        <View style={[styles.dashboardCard, { backgroundColor: theme.ui.level2 + "E6", borderColor: theme.ui.level4 }]}>
          {/* Stats Row */}
          <View style={styles.statsRow}>
            {[
              { label: "604 Sayfa", icon: "book-outline", color: theme.brand.green },
              { label: "30 Cüz", icon: "bookmarks-outline", color: theme.brand.purple },
              { label: "114 Sure", icon: "list-outline", color: theme.accent },
              { label: "6236 Ayet", icon: "sparkles-outline", color: theme.brand.gold },
            ].map((stat) => (
              <View key={stat.label} style={styles.statCell}>
                <Ionicons name={stat.icon as any} size={15} color={stat.color} style={{ marginBottom: 4 }} />
                <Text style={[styles.statLabelText, { color: theme.text.level1 }]}>
                  {stat.label}
                </Text>
              </View>
            ))}
          </View>

          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => setSettingsModalVisible(true)}
            style={[
              styles.settingsSummary,
              {
                backgroundColor: theme.ui.level3,
                borderColor: theme.ui.level4,
              },
            ]}
          >
            <View style={styles.settingsSummaryHeader}>
              <View style={styles.settingsSummaryTitleWrap}>
                <IconSymbol
                  family="Ionicons"
                  name="options-outline"
                  size={14}
                  color={theme.accent}
                />
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.settingsSummaryTitle,
                    { color: theme.text.level1 },
                  ]}
                >
                  Seçili Kuran Ayarları
                </Text>
              </View>
              <IconSymbol
                family="Ionicons"
                name="chevron-forward"
                size={14}
                color={theme.text.level4}
              />
            </View>
            <View style={styles.settingsChipRow}>
              {[
                {
                  label: `${selectedTranslationLabel} · ${
                    settingsState.quranOfflineMode ? "Yerel" : "Online"
                  }`,
                  icon: "book-outline",
                  color: theme.accent,
                },
                {
                  label: mealDisplayLabel,
                  icon: "eye-outline",
                  color: theme.brand.green,
                },
                {
                  label: selectedReciter.label,
                  icon: "volume-medium-outline",
                  color: theme.brand.purple,
                },
                {
                  label: audioModeLabel,
                  icon: "play-skip-forward-outline",
                  color: theme.brand.gold,
                },
                {
                  label: followModeLabel,
                  icon: "scan-outline",
                  color: settingsState.quranAudioFollowMode
                    ? theme.success
                    : theme.text.level4,
                },
              ].map((item) => (
                <View
                  key={item.label}
                  style={[
                    styles.settingsChip,
                    {
                      backgroundColor: item.color + "16",
                      borderColor: item.color + "35",
                    },
                  ]}
                >
                  <IconSymbol
                    family="Ionicons"
                    name={item.icon as any}
                    size={12}
                    color={item.color}
                  />
                  <Text
                    allowFontScaling={false}
                    numberOfLines={1}
                    style={[styles.settingsChipText, { color: item.color }]}
                  >
                    {item.label}
                  </Text>
                </View>
              ))}
            </View>
          </TouchableOpacity>

          {/* Günün Ayeti Container */}
          <View style={[styles.verseContainer, { backgroundColor: theme.ui.level3, borderColor: theme.ui.level4 }]}>
            <View style={styles.verseHeaderRow}>
              <Ionicons name="bookmark" size={12} color={theme.brand.gold} />
              <Text style={[styles.verseTitleText, { color: theme.brand.gold }]}>GÜNÜN AYETİ</Text>
            </View>
            <Text style={[styles.verseBodyText, { color: theme.text.level2 }]}>
              {`"${verseOfTheDay.text}"`}
            </Text>
            <Text style={[styles.verseRefText, { color: theme.text.level3 }]}>
              {verseOfTheDay.surah}
            </Text>
          </View>
        </View>

        {/* ── YÖNLENDİRME BUTONLARI (INTERACTIVE CATEGORIES) ── */}

        {/* Mushaf (Kur'an) */}
        <TouchableOpacity
          style={[styles.buttonContainer, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level4 }]}
          activeOpacity={0.75}
          onPress={() => router.push("../screens/Quran/Mushaf/FullMushaf")}
        >
          <View style={[{ backgroundColor: theme.brand.green + "25", }, styles.buttonIcon]}>
            <IconSymbol
              family="MaterialCommunityIcons"
              name="book-open-page-variant"
              size={28}
              color={theme.brand.green}
            />
          </View>
          <View style={styles.buttonContent}>
            <Text style={[styles.buttonTitle, { color: theme.text.level1 }]}>Mushaf-ı Şerif</Text>
            <Text style={[styles.buttonDesc, { color: theme.text.level3 }]}>
              {"Kur'an'ı sayfa sayfa okuyun, kaldığınız yeri kaydedin."}
            </Text>
            
            {/* Mushaf Progress */}
            <View style={styles.progressSection}>
              <View style={styles.progressTextRow}>
                <Text style={[styles.progressInfoText, { color: theme.brand.green }]}>
                  {savedPage ? `En Son: Sayfa ${savedPage} / 604` : "Henüz bir sayfa kaydetmediniz"}
                </Text>
                {savedPage !== null && (
                  <Text style={[styles.progressPercentText, { color: theme.brand.green }]}>
                    %{quranProgressPercent}
                  </Text>
                )}
              </View>
              <View style={[styles.progressBarBg, { backgroundColor: theme.ui.level3 }]}>
                <View
                  style={[
                    styles.progressBarFill,
                    {
                      backgroundColor: theme.brand.green,
                      width: `${savedPage ? quranProgressPercent : 0}%`,
                    },
                  ]}
                />
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {/* Sureler */}
        <TouchableOpacity
          style={[styles.buttonContainer, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level4 }]}
          activeOpacity={0.75}
          onPress={() => router.push("../screens/Quran/Sura/SuraListView")}
        >
          <View style={[{ backgroundColor: theme.accent + "25",  }, styles.buttonIcon]}>
            <IconSymbol
              family="FontAwesome6"
              name="list-ol"
              size={28}
              color={theme.accent}
            />
          </View>
          <View style={styles.buttonContent}>
            <Text style={[styles.buttonTitle, { color: theme.text.level1 }]}>Sureler (Sure Listesi)</Text>
            <Text style={[styles.buttonDesc, { color: theme.text.level3 }]}>
              114 sure listesi. Arapça metin, meal ve tefsir okumaları.
            </Text>
            
            {/* Sureler Memorize stats */}
            <View style={styles.progressSection}>
              <View style={styles.progressTextRow}>
                <Text style={[styles.progressInfoText, { color: theme.accent }]}>
                  Ezberlenen: {totalMemorizedAyahs} / {TOTAL_QURAN_AYAHS} Ayet
                </Text>
                {totalMemorizedAyahs > 0 && (
                  <Text style={[styles.progressPercentText, { color: theme.accent }]}>
                    %{memorizedAyahProgressPercent}
                  </Text>
                )}
              </View>
              <View style={[styles.progressBarBg, { backgroundColor: theme.ui.level3 }]}>
                <View
                  style={[
                    styles.progressBarFill,
                    {
                      backgroundColor: theme.accent,
                      width: `${memorizedAyahProgressPercent}%`,
                    },
                  ]}
                />
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {/* Cüzler */}
        <TouchableOpacity
          style={[styles.buttonContainer, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level4 }]}
          activeOpacity={0.75}
          onPress={() => router.push("../screens/Quran/Juz/JuzListView")}
        >
          <View style={[{ backgroundColor: theme.brand.purple + "25", }, styles.buttonIcon]}>
            <IconSymbol
              family="MaterialCommunityIcons"
              name="newspaper-variant-outline"
              size={28}
              color={theme.brand.purple}
            />
          </View>
          <View style={styles.buttonContent}>
            <Text style={[styles.buttonTitle, { color: theme.text.level1 }]}>Cüzler</Text>
            <Text style={[styles.buttonDesc, { color: theme.text.level3 }]}>
              30 cüz arasından hızlıca seçim yapın ve hatminize yön verin.
            </Text>
            
            {/* Cüz progress bar */}
            <View style={styles.progressSection}>
              <View style={styles.progressTextRow}>
                <Text style={[styles.progressInfoText, { color: theme.brand.purple }]}>
                  Okunan: {completedJuzs} / 30 Cüz
                </Text>
                {completedJuzs > 0 && (
                  <Text style={[styles.progressPercentText, { color: theme.brand.purple }]}>
                    %{juzProgressPercent}
                  </Text>
                )}
              </View>
              <View style={[styles.progressBarBg, { backgroundColor: theme.ui.level3 }]}>
                <View
                  style={[
                    styles.progressBarFill,
                    {
                      backgroundColor: theme.brand.purple,
                      width: `${juzProgressPercent}%`,
                    },
                  ]}
                />
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {/* Elif-Ba */}
        <TouchableOpacity
          style={[styles.buttonContainer, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level4 }]}
          activeOpacity={0.75}
          onPress={() => router.push("../screens/Quran/ElifBa/ElifBa")}
        >
          <View style={[{ backgroundColor: theme.brand.gold + "25",  }, styles.buttonIcon]}>
            <IconSymbol
              family="Ionicons"
              name="language"
              size={28}
              color={theme.brand.gold}
            />
          </View>
          <View style={styles.buttonContent}>
            <Text style={[styles.buttonTitle, { color: theme.text.level1 }]}>Elif-Ba Akademisi</Text>
            <Text style={[styles.buttonDesc, { color: theme.text.level3 }]}>
              Arapça öğrenim haritası, cüz dersleri ve sesli sınavlar.
            </Text>
            
            {/* Elif-Ba progress bar */}
            <View style={styles.progressSection}>
              <View style={styles.progressTextRow}>
                <Text style={[styles.progressInfoText, { color: theme.brand.gold }]}>
                  İlerleme: {totalElifbaSteps} / 34 Aşama
                </Text>
                {totalElifbaSteps > 0 && (
                  <Text style={[styles.progressPercentText, { color: theme.brand.gold }]}>
                    %{elifbaProgressPercent}
                  </Text>
                )}
              </View>
              <View style={[styles.progressBarBg, { backgroundColor: theme.ui.level3 }]}>
                <View
                  style={[
                    styles.progressBarFill,
                    {
                      backgroundColor: theme.brand.gold,
                      width: `${elifbaProgressPercent}%`,
                    },
                  ]}
                />
              </View>
            </View>
          </View>
        </TouchableOpacity>
      </ScrollView>
      </TabScrollMarker>
      <QuranSettingsModal
        visible={settingsModalVisible}
        onClose={() => setSettingsModalVisible(false)}
      />
    </SafeAreaView>
  );
};

export default Quran;

/* ─── Styles & Custom Aesthetic Tokens ──────────────────────────── */

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 110,
    alignItems: "center",
  },
  titleContainer: {
    width: "100%",
    marginBottom: 20,
    marginTop: 8,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  titleTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  titleText: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  subtitleText: {
    fontSize: 12,
    marginTop: 4,
    fontWeight: "600",
  },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  /* Premium Dashboard & Verse of the Day Card */
  dashboardCard: {
    width: "100%",
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  statCell: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 4,
  },
  statLabelText: {
    fontSize: 11,
    fontWeight: "800",
  },
  settingsSummary: {
    width: "100%",
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
    marginBottom: 12,
  },
  settingsSummaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 8,
  },
  settingsSummaryTitleWrap: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  settingsSummaryTitle: {
    fontSize: 11,
    fontWeight: "900",
  },
  settingsChipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  settingsChip: {
    maxWidth: "100%",
    minHeight: 26,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  settingsChipText: {
    flexShrink: 1,
    fontSize: 10,
    fontWeight: "900",
  },
  verseContainer: {
    width: "100%",
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
  },
  verseHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
    gap: 4,
  },
  verseTitleText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  verseBodyText: {
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 16,
    fontStyle: "italic",
  },
  verseRefText: {
    fontSize: 9,
    fontWeight: "600",
    textAlign: "right",
    marginTop: 4,
  },

  /* Buttons & Categories elements */
  buttonContainer: {
    width: "100%",
    borderRadius: 24,
    borderWidth: 1,
    marginTop: 14,
    padding: 7,
    paddingRight:14
    ,
    flexDirection: "row",
    gap: 14,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  buttonIcon: {
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 18,
    
  },
  buttonContent: {
    flex: 1,
  },
  buttonTitle: {
    fontSize: 15,
    fontWeight: "800",
  },
  buttonDesc: {
    fontSize: 10,
    fontWeight: "600",
    lineHeight: 13,
    marginTop: 2,
    marginBottom: 6,
  },

  /* Progress sub-section inside category buttons */
  progressSection: {
    width: "100%",
  },
  progressTextRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 3,
  },
  progressInfoText: {
    fontSize: 9,
    fontWeight: "800",
  },
  progressPercentText: {
    fontSize: 9,
    fontWeight: "900",
  },
  progressBarBg: {
    width: "100%",
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 2,
  },
});
