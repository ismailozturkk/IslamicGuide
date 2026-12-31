import { trUpper } from "@/utils/turkishText";
import IconSymbol from "@/components/IconSymbol";
import { useHaptics } from "@/hooks/useHaptics";
import { useTheme } from "@/hooks/useTheme";
import nuzulData from "@/json/nuzul_Timeline/nuzulTimeline.json";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NUZUL_STORAGE_KEY } from "@/constants/nuzul";
import {
  Dimensions,
  FlatList,
  Keyboard,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/* ─── Types ─────────────────────────────────────────────────────── */
interface Verse {
  verseNo: number;
  arabic: string;
  translation: string;
}
interface NuzulEntry {
  nuzulOrder: number;
  surahName: string;
  revealedVerses: string;
  title: string;
  period: string;
  location: string;
  timeframe: string;
  description: string;
  details: string;
  keyFigures: string[];
  verses: Verse[];
}

const data = nuzulData as NuzulEntry[];
const { width: SCREEN_W } = Dimensions.get("window");

/* Yol durağı genişliği */
const STOP_W = 64;

const periodColor = (period: string, theme: any) =>
  period?.toLowerCase().includes("medine") ? theme.brand.emerald : theme.brand.gold;

const shortName = (name: string) => name.replace(/\s*Suresi$/i, "").trim();

/* ─── Üst "Yol" Gezinme Şeridi ──────────────────────────────────── */
const RoadStrip = ({
  activeIndex,
  onSelect,
  theme,
  roadRef,
}: {
  activeIndex: number;
  onSelect: (i: number) => void;
  theme: any;
  roadRef: React.RefObject<ScrollView | null>;
}) => {
  return (
    <View style={styles.roadWrap}>
      <ScrollView
        ref={roadRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.roadContent}
        scrollEventThrottle={16}
      >
        {data.map((entry, i) => {
          const color = periodColor(entry.period, theme);
          const isActive = i === activeIndex;
          const isPassed = i < activeIndex;
          // Yol parçaları: aktif/geçilmiş kısım renkli, kalanı soluk
          const leftDone = i <= activeIndex; // i-1 ↔ i arası
          const rightDone = i < activeIndex; // i ↔ i+1 arası

          return (
            <TouchableOpacity
              key={entry.nuzulOrder}
              activeOpacity={0.8}
              onPress={() => onSelect(i)}
              style={[styles.stop, { width: STOP_W }]}
            >
              {/* Yol çizgisi (düğüm merkezinden geçer) */}
              <View style={styles.roadLineRow} pointerEvents="none">
                <View
                  style={[
                    styles.roadHalf,
                    { backgroundColor: i === 0 ? "transparent" : leftDone ? color : theme.ui.level3 },
                  ]}
                />
                <View
                  style={[
                    styles.roadHalf,
                    { backgroundColor: i === data.length - 1 ? "transparent" : rightDone ? color : theme.ui.level3 },
                  ]}
                />
              </View>

              {/* Numaralı düğüm */}
              <View
                style={[
                  styles.stopNode,
                  { backgroundColor: theme.ui.level1 },
                  isActive
                    ? { backgroundColor: color, borderColor: color, transform: [{ scale: 1.12 }] }
                    : isPassed
                      ? { backgroundColor: theme.ui.level2, borderColor: color }
                      : { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.stopNodeNum,
                    { color: isActive ? theme.ui.level1 : isPassed ? color : theme.text.level4 },
                  ]}
                >
                  {entry.nuzulOrder}
                </Text>
              </View>

              {/* Sure adı */}
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                style={[
                  styles.stopName,
                  { color: isActive ? theme.text.level1 : theme.text.level4, fontWeight: isActive ? "800" : "600" },
                ]}
              >
                {shortName(entry.surahName)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

/* ─── Tek Sayfa (bir sure) ──────────────────────────────────────── */
const NuzulPage = ({ entry, theme }: { entry: NuzulEntry; theme: any }) => {
  const color = periodColor(entry.period, theme);

  return (
    <View style={{ width: SCREEN_W }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.pageContent}>
        {/* ── Hero ── */}
        <View style={[styles.hero, { backgroundColor: color + "12", borderColor: color + "30" }]}>
          <Text allowFontScaling={false} style={[styles.heroWatermark, { color: color + "1f" }]}>
            {entry.nuzulOrder}
          </Text>

          <View style={styles.heroBadges}>
            <View style={[styles.heroBadge, { backgroundColor: color + "22" }]}>
              <Text allowFontScaling={false} style={[styles.heroBadgeText, { color }]}>
                {entry.nuzulOrder}. NÜZUL
              </Text>
            </View>
            <View style={[styles.heroBadge, { backgroundColor: color + "22" }]}>
              <IconSymbol family="FontAwesome6" name="kaaba" size={9} color={color} />
              <Text allowFontScaling={false} style={[styles.heroBadgeText, { color }]}>
                {entry.period}
              </Text>
            </View>
          </View>

          <Text allowFontScaling={false} style={[styles.heroSurah, { color: theme.text.level1 }]}>
            {entry.surahName}
          </Text>
          <Text allowFontScaling={false} style={[styles.heroTitle, { color }]}>
            {entry.title}
          </Text>
        </View>

        {/* ── Konum & Zaman ── */}
        <View style={[styles.metaCard, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}>
          <View style={styles.metaItem}>
            <View style={[styles.metaIcon, { backgroundColor: color + "1a" }]}>
              <IconSymbol family="Ionicons" name="location" size={13} color={color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text allowFontScaling={false} style={[styles.metaLabel, { color: theme.text.level4 }]}>MEKÂN</Text>
              <Text allowFontScaling={false} style={[styles.metaValue, { color: theme.text.level1 }]}>{entry.location}</Text>
            </View>
          </View>
          <View style={[styles.metaDivider, { backgroundColor: theme.ui.level3 }]} />
          <View style={styles.metaItem}>
            <View style={[styles.metaIcon, { backgroundColor: color + "1a" }]}>
              <IconSymbol family="Ionicons" name="time" size={13} color={color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text allowFontScaling={false} style={[styles.metaLabel, { color: theme.text.level4 }]}>ZAMAN</Text>
              <Text allowFontScaling={false} style={[styles.metaValue, { color: theme.text.level1 }]}>{entry.timeframe}</Text>
            </View>
          </View>
        </View>

        {/* ── Açıklama (callout) ── */}
        <View style={[styles.callout, { backgroundColor: color + "10", borderLeftColor: color }]}>
          <Text allowFontScaling={false} style={[styles.calloutText, { color: theme.text.level2 }]}>
            {entry.description}
          </Text>
        </View>

        {/* ── Detaylar ── */}
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <View style={[styles.sectionBar, { backgroundColor: color }]} />
            <Text allowFontScaling={false} style={[styles.sectionTitle, { color: theme.text.level2 }]}>
              NÜZUL SEBEBİ & DETAYLAR
            </Text>
          </View>
          <Text allowFontScaling={false} style={[styles.detailsText, { color: theme.text.level2 }]}>
            {entry.details}
          </Text>
        </View>

        {/* ── Önemli Şahsiyetler ── */}
        {entry.keyFigures?.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <View style={[styles.sectionBar, { backgroundColor: color }]} />
              <Text allowFontScaling={false} style={[styles.sectionTitle, { color: theme.text.level2 }]}>
                ÖNEMLİ ŞAHSİYETLER
              </Text>
            </View>
            <View style={styles.figuresWrap}>
              {entry.keyFigures.map((fig) => (
                <View key={fig} style={[styles.figureChip, { backgroundColor: color + "14", borderColor: color + "33" }]}>
                  <IconSymbol family="Ionicons" name="person" size={10} color={color} />
                  <Text allowFontScaling={false} style={[styles.figureText, { color: theme.text.level2 }]}>{fig}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ── Ayetler ── */}
        {entry.verses?.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <View style={[styles.sectionBar, { backgroundColor: color }]} />
              <Text allowFontScaling={false} style={[styles.sectionTitle, { color: theme.text.level2 }]}>
                İLK İNEN AYETLER · {trUpper(entry.revealedVerses)}
              </Text>
            </View>
            <View style={{ gap: 10 }}>
              {entry.verses.map((v) => (
                <View key={v.verseNo} style={[styles.verseBox, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}>
                  <View style={[styles.verseNoBadge, { backgroundColor: color + "22" }]}>
                    <Text allowFontScaling={false} style={[styles.verseNoText, { color }]}>{v.verseNo}</Text>
                  </View>
                  <Text allowFontScaling={false} style={[styles.verseArabic, { color: theme.text.level1 }]}>{v.arabic}</Text>
                  <View style={[styles.verseDivider, { backgroundColor: theme.ui.level3 }]} />
                  <Text allowFontScaling={false} style={[styles.verseTrans, { color: theme.text.level3 }]}>{v.translation}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

/* ─── Ana Ekran ─────────────────────────────────────────────────── */
const NuzulTimeline = () => {
  const theme = useTheme();
  const { triggerHaptic } = useHaptics();
  const [activeIndex, setActiveIndex] = useState(0);

  const [jumpVisible, setJumpVisible] = useState(false);
  const [jumpValue, setJumpValue] = useState("");

  const [ready, setReady] = useState(false);
  const [initialIndex, setInitialIndex] = useState(0);

  const pagerRef = useRef<FlatList<NuzulEntry>>(null);
  const roadRef = useRef<ScrollView>(null);

  /* Kaydedilen son konumu yükle (kaldığı yer) */
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(NUZUL_STORAGE_KEY);
        const idx = saved != null ? Math.max(0, Math.min(data.length - 1, parseInt(saved, 10) || 0)) : 0;
        if (!active) return;
        setInitialIndex(idx);
        setActiveIndex(idx);
        // Yol şeridini kayıtlı durağa ortala
        requestAnimationFrame(() => {
          const offset = Math.max(0, idx * STOP_W - SCREEN_W / 2 + STOP_W / 2);
          roadRef.current?.scrollTo({ x: offset, animated: false });
        });
      } catch {
        // sessizce geç
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  /* Aktif konum değiştikçe kaydet */
  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(NUZUL_STORAGE_KEY, String(activeIndex)).catch(() => {});
  }, [activeIndex, ready]);

  const accent = periodColor(data[activeIndex]?.period ?? "", theme);

  /* Yol şeridini aktif durağı ortalayacak şekilde kaydır */
  const centerRoad = useCallback((index: number) => {
    const offset = Math.max(0, index * STOP_W - SCREEN_W / 2 + STOP_W / 2);
    roadRef.current?.scrollTo({ x: offset, animated: true });
  }, []);

  /* Belirli bir sayfaya git */
  const goTo = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(data.length - 1, index));
      triggerHaptic();
      pagerRef.current?.scrollToOffset({ offset: clamped * SCREEN_W, animated: true });
      setActiveIndex(clamped);
      centerRoad(clamped);
    },
    [centerRoad, triggerHaptic],
  );

  /* Numara ile sayfaya atla */
  const jumpNum = parseInt(jumpValue, 10);
  const jumpValid = !isNaN(jumpNum) && jumpNum >= 1 && jumpNum <= data.length;
  const jumpPreviewName = jumpValid ? data[jumpNum - 1].surahName : "";

  const openJump = useCallback(() => {
    triggerHaptic();
    setJumpValue("");
    setJumpVisible(true);
  }, [triggerHaptic]);

  const submitJump = useCallback(() => {
    if (!jumpValid) return;
    Keyboard.dismiss();
    setJumpVisible(false);
    setJumpValue("");
    goTo(jumpNum - 1);
  }, [jumpValid, jumpNum, goTo]);

  /* Kaydırma bitince aktif sayfayı hesapla */
  const onMomentumEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const index = Math.round(e.nativeEvent.contentOffset.x / SCREEN_W);
      if (index !== activeIndex) {
        setActiveIndex(index);
        centerRoad(index);
      }
    },
    [activeIndex, centerRoad],
  );

  const renderPage = useCallback(
    ({ item }: { item: NuzulEntry }) => <NuzulPage entry={item} theme={theme} />,
    [theme],
  );

  const getItemLayout = useCallback(
    (_: any, index: number) => ({ length: SCREEN_W, offset: SCREEN_W * index, index }),
    [],
  );

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.ui.level1 }]}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={router.back} style={[styles.iconBtn, { backgroundColor: theme.ui.level2 }]} activeOpacity={0.7}>
          <IconSymbol family="Ionicons" name="arrow-back" size={20} color={accent} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text allowFontScaling={false} style={[styles.headerTitle, { color: theme.text.level1 }]}>Nüzul Sırası</Text>
          <Text allowFontScaling={false} style={[styles.headerSub, { color: theme.text.level4 }]}>
            {activeIndex + 1} / {data.length} · Kur’an’ın iniş yolu
          </Text>
        </View>
        <TouchableOpacity
          onPress={openJump}
          activeOpacity={0.75}
          style={[styles.counterBadge, { backgroundColor: accent + "1f", borderColor: accent + "40" }]}
        >
          <Text allowFontScaling={false} style={[styles.counterText, { color: accent }]}>
            {activeIndex + 1}
          </Text>
          <IconSymbol family="Ionicons" name="chevron-expand" size={9} color={accent} />
        </TouchableOpacity>
      </View>

      {/* ── Üst Yol Şeridi ── */}
      <RoadStrip activeIndex={activeIndex} onSelect={goTo} theme={theme} roadRef={roadRef} />

      {/* ── Yatay Kaydırılabilir Sayfalar ── */}
      {ready ? (
        <FlatList
          ref={pagerRef}
          data={data}
          keyExtractor={(item) => String(item.nuzulOrder)}
          renderItem={renderPage}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onMomentumEnd}
          getItemLayout={getItemLayout}
          initialScrollIndex={initialIndex}
          initialNumToRender={2}
          windowSize={3}
          style={{ flex: 1 }}
        />
      ) : (
        <View style={{ flex: 1 }} />
      )}

      {/* ── Alt Gezinme ── */}
      <View style={[styles.bottomBar, { borderTopColor: theme.ui.level3 }]}>
        <TouchableOpacity
          onPress={() => goTo(activeIndex - 1)}
          disabled={activeIndex === 0}
          style={[styles.navBtn, { backgroundColor: theme.ui.level2, opacity: activeIndex === 0 ? 0.4 : 1 }]}
          activeOpacity={0.75}
        >
          <IconSymbol family="Ionicons" name="chevron-back" size={18} color={accent} />
          <Text allowFontScaling={false} style={[styles.navBtnText, { color: theme.text.level2 }]}>Önceki</Text>
        </TouchableOpacity>

        <View style={styles.dotsWrap}>
          <Text allowFontScaling={false} style={[styles.swipeHint, { color: theme.text.level4 }]}>
            Kaydırarak ilerle
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => goTo(activeIndex + 1)}
          disabled={activeIndex === data.length - 1}
          style={[styles.navBtn, { backgroundColor: theme.ui.level2, opacity: activeIndex === data.length - 1 ? 0.4 : 1 }]}
          activeOpacity={0.75}
        >
          <Text allowFontScaling={false} style={[styles.navBtnText, { color: theme.text.level2 }]}>Sonraki</Text>
          <IconSymbol family="Ionicons" name="chevron-forward" size={18} color={accent} />
        </TouchableOpacity>
      </View>

      {/* ── Numara ile Atlama Modalı ── */}
      <Modal visible={jumpVisible} transparent animationType="fade" onRequestClose={() => setJumpVisible(false)}>
        <Pressable
          style={styles.jumpOverlay}
          onPress={() => {
            Keyboard.dismiss();
            setJumpVisible(false);
          }}
        >
          <Pressable style={[styles.jumpCard, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]} onPress={() => {}}>
            <View style={[styles.jumpIconWrap, { backgroundColor: accent + "1f" }]}>
              <IconSymbol family="FontAwesome6" name="book-quran" size={20} color={accent} />
            </View>
            <Text allowFontScaling={false} style={[styles.jumpTitle, { color: theme.text.level1 }]}>Nüzul Sırasına Git</Text>
            <Text allowFontScaling={false} style={[styles.jumpSub, { color: theme.text.level4 }]}>
              1 - {data.length} arası bir numara girin
            </Text>

            <TextInput
              value={jumpValue}
              onChangeText={(t) => setJumpValue(t.replace(/[^0-9]/g, ""))}
              keyboardType="number-pad"
              autoFocus
              maxLength={3}
              placeholder="örn. 5"
              placeholderTextColor={theme.text.level5}
              onSubmitEditing={submitJump}
              returnKeyType="go"
              style={[
                styles.jumpInput,
                { color: theme.text.level1, backgroundColor: theme.ui.level1, borderColor: jumpValid ? accent : theme.ui.level3 },
              ]}
            />

            {jumpPreviewName ? (
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.jumpPreview, { color: accent }]}>
                → {jumpPreviewName}
              </Text>
            ) : jumpValue ? (
              <Text allowFontScaling={false} style={[styles.jumpPreview, { color: theme.error }]}>Geçersiz numara</Text>
            ) : (
              <View style={{ height: 18 }} />
            )}

            <View style={styles.jumpBtns}>
              <TouchableOpacity
                onPress={() => {
                  setJumpVisible(false);
                  setJumpValue("");
                }}
                style={[styles.jumpBtn, { backgroundColor: theme.ui.level3 }]}
                activeOpacity={0.8}
              >
                <Text allowFontScaling={false} style={[styles.jumpBtnText, { color: theme.text.level2 }]}>İptal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={submitJump}
                disabled={!jumpValid}
                style={[styles.jumpBtn, { backgroundColor: jumpValid ? accent : theme.ui.level3, opacity: jumpValid ? 1 : 0.5 }]}
                activeOpacity={0.8}
              >
                <Text allowFontScaling={false} style={[styles.jumpBtnText, { color: jumpValid ? theme.ui.level1 : theme.text.level4 }]}>Git</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
};

export default NuzulTimeline;

/* ─── Styles ────────────────────────────────────────────────────── */
const styles = StyleSheet.create({
  root: { flex: 1 },

  /* Header */
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 8,
  },
  iconBtn: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  headerCenter: { alignItems: "center", flex: 1 },
  headerTitle: { fontSize: 17, fontWeight: "800", letterSpacing: 0.3 },
  headerSub: { fontSize: 10.5, marginTop: 2 },
  counterBadge: { minWidth: 38, height: 38, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  counterText: { fontSize: 15, fontWeight: "900" },

  /* Numara ile atlama modalı */
  jumpOverlay: { flex: 1, backgroundColor: "#000000aa", alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  jumpCard: { width: "100%", maxWidth: 320, borderRadius: 22, borderWidth: 1, padding: 22, alignItems: "center" },
  jumpIconWrap: { width: 48, height: 48, borderRadius: 15, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  jumpTitle: { fontSize: 17, fontWeight: "800", letterSpacing: 0.2 },
  jumpSub: { fontSize: 12, marginTop: 4, marginBottom: 16 },
  jumpInput: {
    width: "100%",
    height: 54,
    borderRadius: 14,
    borderWidth: 1.5,
    textAlign: "center",
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: 2,
  },
  jumpPreview: { fontSize: 13, fontWeight: "700", marginTop: 8, height: 18 },
  jumpBtns: { flexDirection: "row", gap: 10, marginTop: 16, width: "100%" },
  jumpBtn: { flex: 1, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  jumpBtnText: { fontSize: 14, fontWeight: "800" },

  /* Yol şeridi */
  roadWrap: { paddingVertical: 8 },
  roadContent: { paddingHorizontal: 16, alignItems: "flex-start" },
  stop: { alignItems: "center", paddingTop: 2 },
  roadLineRow: { position: "absolute", top: 2 + 15 - 1.25, left: 0, right: 0, height: 2.5, flexDirection: "row", zIndex: 0 },
  roadHalf: { flex: 1, height: 2.5 },
  stopNode: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  stopNodeNum: { fontSize: 12, fontWeight: "900" },
  stopName: { fontSize: 9, marginTop: 4, maxWidth: STOP_W - 6, textAlign: "center" },

  /* Sayfa */
  pageContent: { paddingHorizontal: 18, paddingTop: 6, paddingBottom: 24, gap: 14 },

  /* Hero */
  hero: { borderRadius: 20, borderWidth: 1, padding: 18, overflow: "hidden", gap: 8 },
  heroWatermark: { position: "absolute", right: 6, top: -18, fontSize: 110, fontWeight: "900" },
  heroBadges: { flexDirection: "row", gap: 8 },
  heroBadge: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 4 },
  heroBadgeText: { fontSize: 10, fontWeight: "800", letterSpacing: 0.5 },
  heroSurah: { fontSize: 26, fontWeight: "900", letterSpacing: 0.2, marginTop: 2 },
  heroTitle: { fontSize: 15, fontWeight: "700", lineHeight: 21 },

  /* Meta */
  metaCard: { borderRadius: 16, borderWidth: 1, padding: 6 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 10, padding: 8 },
  metaIcon: { width: 30, height: 30, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  metaLabel: { fontSize: 10, fontWeight: "700", letterSpacing: 0.4 },
  metaValue: { fontSize: 13, fontWeight: "600", marginTop: 1, lineHeight: 18 },
  metaDivider: { height: 1, marginHorizontal: 8 },

  /* Callout */
  callout: { borderRadius: 14, borderLeftWidth: 3, padding: 14 },
  calloutText: { fontSize: 13.5, lineHeight: 21, fontWeight: "500", fontStyle: "italic" },

  /* Section */
  section: { gap: 10 },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  sectionBar: { width: 4, height: 15, borderRadius: 2 },
  sectionTitle: { fontSize: 13, fontWeight: "800", letterSpacing: 0.2 },
  detailsText: { fontSize: 14, lineHeight: 23 },

  /* Figures */
  figuresWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  figureChip: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 12, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6 },
  figureText: { fontSize: 12, fontWeight: "600" },

  /* Verses */
  verseBox: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 9 },
  verseNoBadge: { alignSelf: "flex-start", minWidth: 22, height: 22, borderRadius: 7, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  verseNoText: { fontSize: 11, fontWeight: "800" },
  verseArabic: { fontSize: 22, lineHeight: 40, textAlign: "right", writingDirection: "rtl" },
  verseDivider: { height: 1, width: "100%" },
  verseTrans: { fontSize: 13, lineHeight: 20 },

  /* Alt gezinme */
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  navBtn: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 9 },
  navBtnText: { fontSize: 13, fontWeight: "700" },
  dotsWrap: { flex: 1, alignItems: "center" },
  swipeHint: { fontSize: 11, fontWeight: "600", fontStyle: "italic" },
});
