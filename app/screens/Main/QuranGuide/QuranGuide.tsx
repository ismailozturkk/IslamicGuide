import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import QuranJSON from "@/json/quran/core/Quran.json";
import { router } from "expo-router";
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import QuranProvision from "./QuranProvision.json";

/* ─── Types ─────────────────────────────────────────────────────── */
interface Verse {
  surah_index: number;
  surah: string;
  ayah: number | string; // some entries have "16-17" ranges
  text: string;
  keywords: string[];
}
interface Category {
  category_id: number;
  category_name: string;
  description: string;
  verses: Verse[];
}

/* ─── Data ──────────────────────────────────────────────────────── */
const categories: Category[] = QuranProvision.categories as Category[];

/* Quran.json → quick lookup map: "surahIndex_ayahNumber" → arabic text */
const arabicMap = new Map<string, string>();
(QuranJSON.sura as any[]).forEach((sura, sIdx) => {
  (sura.aya as any[]).forEach((aya) => {
    arabicMap.set(`${sIdx + 1}_${aya.index}`, aya.text as string);
  });
});

function getArabic(surah_index: number, ayah: number | string): string {
  // For range ayahs like "16-17", take the first number
  const ayahNum = typeof ayah === "string" ? ayah.split("-")[0] : ayah;
  return arabicMap.get(`${surah_index}_${ayahNum}`) ?? "";
}

/* ─── Category icons ────────────────────────────────────────────── */
const CAT_ICONS: Record<string, string> = {
  Sabır: "🌿",
  Şükür: "🙏",
  "Korku ve Üzüntü": "🌙",
  Tevekkül: "⚓",
  Dua: "🤲",
  Affetmek: "💫",
  Adalet: "⚖️",
  İlim: "📖",
  Ahiret: "✨",
  "İyilik ve Yardımlaşma": "❤️",
  "Tövbe ve Bağışlanma": "🕊️",
  "Anne, Baba ve Aile": "🏡",
  Umut: "🌅",
  "Güzel Ahlak": "⭐",
};

/* ─── Verse Card ─────────────────────────────────────────────────── */
const VerseCard = ({
  verse,
  theme,
  styles,
}: {
  verse: Verse;
  theme: any;
  styles: ReturnType<typeof getStyles>;
}) => {
  const [showArabic, setShowArabic] = useState(false);
  const rotAnim = useRef(new Animated.Value(0)).current;

  const arabicText = getArabic(verse.surah_index, verse.ayah);

  const toggleArabic = () => {
    Animated.spring(rotAnim, {
      toValue: showArabic ? 0 : 1,
      useNativeDriver: true,
      friction: 7,
    }).start();
    setShowArabic((v) => !v);
  };

  const chevronRotate = rotAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  return (
    <View style={[styles.verseCard, { borderLeftColor: theme.accent }]}>
      {/* ── Başlık satırı: Surah • Ayet ── */}
      <View style={styles.verseHeader}>
        <View
          style={[styles.refBadge, { backgroundColor: theme.accent + "22" }]}
        >
          <Text
            allowFontScaling={false}
            style={[styles.refText, { color: theme.accent }]}
          >
            {verse.surah} • {verse.ayah}. Ayet
          </Text>
        </View>
      </View>

      {/* ── Türkçe Metin ── */}
      <Text
        allowFontScaling={false}
        style={[styles.verseText, { color: theme.text.level1 }]}
      >
        {verse.text}
      </Text>

      {/* ── Arapça Toggle ── */}
      {arabicText ? (
        <>
          <TouchableOpacity
            onPress={toggleArabic}
            style={styles.arabicToggleBtn}
            activeOpacity={0.7}
          >
            <Text
              allowFontScaling={false}
              style={[styles.arabicToggleLabel, { color: theme.accent }]}
            >
              {showArabic ? "Arapçayı Gizle" : "Arapçasını Göster"}
            </Text>
            <Animated.View style={{ transform: [{ rotate: chevronRotate }] }}>
              <IconSymbol
                family="Ionicons"
                name="chevron-down"
                size={14}
                color={theme.accent}
              />
            </Animated.View>
          </TouchableOpacity>

          {showArabic && (
            <View
              style={[
                styles.arabicBox,
                {
                  backgroundColor: theme.accent + "0d",
                  borderColor: theme.accent + "40",
                },
              ]}
            >
              <Text
                allowFontScaling={false}
                style={[styles.arabicText, { color: theme.text.level1 }]}
              >
                {arabicText}
              </Text>
            </View>
          )}
        </>
      ) : null}

      {/* ── Keywords ── */}
      <View style={styles.kwRow}>
        {verse.keywords.map((kw) => (
          <View
            key={kw}
            style={[styles.kwChip, { backgroundColor: theme.ui.level3 }]}
          >
            <Text
              allowFontScaling={false}
              style={[styles.kwText, { color: theme.text.level3 }]}
            >
              #{kw}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};

/* ─── Main Screen ───────────────────────────────────────────────── */
const QuranGuide = () => {
  const theme = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);

  const [activeId, setActiveId] = useState<number>(1);
  const activeCategory = useMemo(
    () => categories.find((c) => c.category_id === activeId) ?? categories[0],
    [activeId],
  );

  const totalVerses = categories.reduce((s, c) => s + c.verses.length, 0);

  const renderVerse = useCallback(
    ({ item }: { item: Verse }) => (
      <VerseCard verse={item} theme={theme} styles={styles} />
    ),
    [theme, styles],
  );

  return (
    <SafeAreaView style={styles.root}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={router.back}
          style={styles.iconBtn}
          activeOpacity={0.7}
        >
          <IconSymbol
            family="Ionicons"
            name="arrow-back"
            size={20}
            color={theme.accent}
          />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text allowFontScaling={false} style={styles.headerTitle}>
            Kur'an Rehberi
          </Text>
          <Text allowFontScaling={false} style={styles.headerSub}>
            {categories.length} konu • {totalVerses} ayet
          </Text>
        </View>

        <View style={styles.iconBtn}>
          <IconSymbol
            family="FontAwesome6"
            name="scale-balanced"
            size={16}
            color={theme.accent}
          />
        </View>
      </View>

      {/* ── Category Chips ── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipScroll}
        style={styles.chipScrollWrapper}
      >
        {categories.map((cat) => {
          const active = cat.category_id === activeId;
          return (
            <TouchableOpacity
              key={cat.category_id}
              style={[
                styles.chip,
                active
                  ? { backgroundColor: theme.accent, borderColor: theme.accent }
                  : {
                      backgroundColor: theme.ui.level2,
                      borderColor: theme.ui.level3,
                    },
              ]}
              onPress={() => setActiveId(cat.category_id)}
              activeOpacity={0.75}
            >
              <Text style={styles.chipEmoji}>
                {CAT_ICONS[cat.category_name] ?? "📌"}
              </Text>
              <Text
                allowFontScaling={false}
                style={[
                  styles.chipLabel,
                  { color: active ? "#fff" : theme.text.level2 },
                ]}
              >
                {cat.category_name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* ── Category Hero Card ── */}
      <View
        style={[
          styles.hero,
          {
            backgroundColor: theme.accent + "12",
            borderColor: theme.accent + "35",
          },
        ]}
      >
        <Text style={styles.heroEmoji}>
          {CAT_ICONS[activeCategory.category_name] ?? "📌"}
        </Text>
        <View style={{ flex: 1 }}>
          <Text
            allowFontScaling={false}
            style={[styles.heroTitle, { color: theme.text.level1 }]}
          >
            {activeCategory.category_name}
          </Text>
          <Text
            allowFontScaling={false}
            style={[styles.heroDesc, { color: theme.text.level3 }]}
            numberOfLines={2}
          >
            {activeCategory.description}
          </Text>
        </View>
        <View style={[styles.countBadge, { backgroundColor: theme.accent }]}>
          <Text allowFontScaling={false} style={styles.countText}>
            {activeCategory.verses.length}
          </Text>
          <Text
            allowFontScaling={false}
            style={[styles.countLabel, { color: "#ffffff99" }]}
          >
            ayet
          </Text>
        </View>
      </View>

      {/* ── Verses ── */}
      <FlatList
        key={activeId}
        data={activeCategory.verses}
        keyExtractor={(v) => `${activeId}_${v.surah_index}_${v.ayah}`}
        renderItem={renderVerse}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        style={styles.flatList}
      />
    </SafeAreaView>
  );
};

export default QuranGuide;

/* ─── Styles ────────────────────────────────────────────────────── */
const getStyles = (theme: any) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: theme.ui.level1,
    },

    /* Header */
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingTop: 6,
      paddingBottom: 10,
    },
    iconBtn: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: theme.ui.level2,
      alignItems: "center",
      justifyContent: "center",
    },
    headerCenter: { alignItems: "center" },
    headerTitle: {
      fontSize: 18,
      fontWeight: "800",
      color: theme.text.level1,
      letterSpacing: 0.3,
    },
    headerSub: {
      fontSize: 11,
      color: theme.text.level4,
      marginTop: 2,
    },

    /* Chips */
    chipScrollWrapper: {
      flexGrow: 0,
      flexShrink: 0,
    },
    chipScroll: {
      paddingHorizontal: 16,
      paddingBottom: 12,
      gap: 8,
      flexDirection: "row",
    },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 20,
      borderWidth: 1,
    },
    chipEmoji: { fontSize: 13 },
    chipLabel: { fontSize: 12, fontWeight: "600" },

    /* Hero */
    hero: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      marginHorizontal: 16,
      marginBottom: 12,
      padding: 13,
      borderRadius: 18,
      borderWidth: 1,
      minHeight: 78,
    },
    heroEmoji: { fontSize: 34 },
    heroTitle: { fontSize: 15, fontWeight: "800" },
    heroDesc: { fontSize: 11, marginTop: 2, lineHeight: 16 },
    countBadge: {
      borderRadius: 12,
      paddingHorizontal: 10,
      paddingVertical: 6,
      alignItems: "center",
    },
    countText: { color: "#fff", fontSize: 18, fontWeight: "800" },
    countLabel: { fontSize: 10, fontWeight: "600" },

    /* List */
    flatList: {
      flex: 1,
    },
    list: {
      paddingHorizontal: 16,
      paddingBottom: 110,
      gap: 12,
    },

    /* Verse Card */
    verseCard: {
      backgroundColor: theme.ui.level2,
      borderRadius: 18,
      padding: 16,
      borderLeftWidth: 3,
      gap: 10,
      borderWidth: 1,
      borderColor: theme.ui.level3,
    },
    verseHeader: {
      flexDirection: "row",
      alignItems: "center",
    },
    refBadge: {
      borderRadius: 8,
      paddingHorizontal: 9,
      paddingVertical: 3,
    },
    refText: { fontSize: 11, fontWeight: "700" },
    verseText: {
      fontSize: 14,
      lineHeight: 22,
      fontWeight: "500",
    },

    /* Arabic toggle */
    arabicToggleBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      alignSelf: "flex-start",
    },
    arabicToggleLabel: { fontSize: 12, fontWeight: "600" },
    arabicBox: {
      borderRadius: 12,
      padding: 14,
      borderWidth: 1,
    },
    arabicText: {
      fontSize: 20,
      lineHeight: 36,
      textAlign: "right",
      fontFamily: undefined, // sistem varsayılan Arapça fontu
      writingDirection: "rtl",
    },

    /* Keywords */
    kwRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 5,
    },
    kwChip: {
      borderRadius: 6,
      paddingHorizontal: 7,
      paddingVertical: 2,
    },
    kwText: { fontSize: 10, fontWeight: "600" },
  });
