import IconSymbol from "@/components/IconSymbol";
import { useHaptics } from "@/hooks/useHaptics";
import { useTheme } from "@/hooks/useTheme";
import hajjData from "@/json/hajj_umrah/hajj.json";
import umrahData from "@/json/hajj_umrah/umrah.json";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Collapsible from "react-native-collapsible";
import { SafeAreaView } from "react-native-safe-area-context";

/* ─── Types ─────────────────────────────────────────────────────── */
interface Dua {
  type: string;
  arabic: string;
  pronunciation: string;
  translation: string;
}
interface Step {
  stepId: string;
  title: string;
  location?: string;
  fikhStatus?: string;
  timeframe?: string;
  details: string;
  duas?: Dua[];
}
interface Section {
  sectionId: string;
  title: string;
  description: string;
  data: Step[];
}

type GuideType = "hajj" | "umrah";

/* "1. Aşama: İhram..." → "İhram..." */
const shortPhase = (title: string) => title.replace(/^\s*\d+\.\s*Aşama\s*:?\s*/i, "").trim();

/* ─── Dua kutusu ────────────────────────────────────────────────── */
const DuaBox = ({ dua, theme }: { dua: Dua; theme: any }) => (
  <View style={[styles.duaBox, { backgroundColor: theme.brand.gold + "0f", borderColor: theme.brand.gold + "33" }]}>
    <View style={[styles.duaTypeBadge, { backgroundColor: theme.brand.gold + "22" }]}>
      <IconSymbol family="FontAwesome6" name="hands-praying" size={9} color={theme.brand.gold} />
      <Text allowFontScaling={false} style={[styles.duaType, { color: theme.brand.gold }]}>{dua.type}</Text>
    </View>
    {!!dua.arabic && <Text allowFontScaling={false} style={[styles.duaArabic, { color: theme.text.level1 }]}>{dua.arabic}</Text>}
    {!!dua.pronunciation && <Text allowFontScaling={false} style={[styles.duaPron, { color: theme.brand.emerald }]}>{dua.pronunciation}</Text>}
    {!!dua.translation && <Text allowFontScaling={false} style={[styles.duaTrans, { color: theme.text.level3 }]}>{dua.translation}</Text>}
  </View>
);

/* ─── Adım kartı (interaktif / açılır-kapanır) ──────────────────── */
const StepCard = ({ step, index, accent, theme }: { step: Step; index: number; accent: string; theme: any }) => {
  const [open, setOpen] = useState(false);
  const { triggerHaptic } = useHaptics();
  const duas = step.duas ?? [];

  return (
    <View style={[styles.stepCard, { backgroundColor: theme.ui.level2, borderColor: open ? accent + "55" : theme.ui.level3 }]}>
      <TouchableOpacity activeOpacity={0.85} onPress={() => { triggerHaptic(); setOpen((v) => !v); }} style={styles.stepHeader}>
        <View style={{ flex: 1, gap: 5 }}>
          <View style={styles.stepTitleRow}>
            <Text allowFontScaling={false} style={[styles.stepIndex, { color: accent }]}>{index + 1}.</Text>
            <Text allowFontScaling={false} style={[styles.stepTitle, { color: theme.text.level1 }]}>{step.title}</Text>
          </View>
          <View style={styles.badgeRow}>
            {!!step.fikhStatus && (
              <View style={[styles.statusBadge, { backgroundColor: theme.brand.cyan + "22" }]}>
                <Text allowFontScaling={false} style={[styles.statusText, { color: theme.brand.cyan }]}>{step.fikhStatus}</Text>
              </View>
            )}
            {!!step.location && (
              <View style={[styles.statusBadge, { backgroundColor: accent + "1c", flexDirection: "row", alignItems: "center", gap: 3 }]}>
                <IconSymbol family="Ionicons" name="location" size={9} color={accent} />
                <Text allowFontScaling={false} numberOfLines={1} style={[styles.statusText, { color: accent, maxWidth: 150 }]}>
                  {step.location.split("(")[0].trim()}
                </Text>
              </View>
            )}
            {duas.length > 0 && (
              <View style={[styles.statusBadge, { backgroundColor: theme.brand.gold + "22" }]}>
                <Text allowFontScaling={false} style={[styles.statusText, { color: theme.brand.gold }]}>🤲 {duas.length}</Text>
              </View>
            )}
          </View>
        </View>
        <IconSymbol family="Ionicons" name={open ? "chevron-up" : "chevron-down"} size={16} color={theme.text.level4} />
      </TouchableOpacity>

      <Collapsible collapsed={!open}>
        <View style={styles.stepBody}>
          <View style={[styles.divider, { backgroundColor: accent + "22" }]} />
          {(!!step.location || !!step.timeframe) && (
            <View style={styles.infoWrap}>
              {!!step.location && (
                <View style={styles.infoItem}>
                  <IconSymbol family="Ionicons" name="location-outline" size={13} color={accent} />
                  <Text allowFontScaling={false} style={[styles.infoText, { color: theme.text.level3 }]}>{step.location}</Text>
                </View>
              )}
              {!!step.timeframe && (
                <View style={styles.infoItem}>
                  <IconSymbol family="Ionicons" name="time-outline" size={13} color={accent} />
                  <Text allowFontScaling={false} style={[styles.infoText, { color: theme.text.level3 }]}>{step.timeframe}</Text>
                </View>
              )}
            </View>
          )}
          <Text allowFontScaling={false} style={[styles.details, { color: theme.text.level2 }]}>{step.details}</Text>
          {duas.map((dua, i) => <DuaBox key={i} dua={dua} theme={theme} />)}
        </View>
      </Collapsible>
    </View>
  );
};

/* ─── Ana ekran ─────────────────────────────────────────────────── */
const HajjUmrahGuide = () => {
  const theme = useTheme();
  const { triggerHaptic } = useHaptics();
  const params = useLocalSearchParams<{ type?: string }>();

  const [type, setType] = useState<GuideType>(params.type === "umrah" ? "umrah" : "hajj");
  const [activePhase, setActivePhase] = useState(0);

  const scrollRef = useRef<ScrollView>(null);
  const chipsRef = useRef<ScrollView>(null);
  const phaseY = useRef<number[]>([]);
  const chipX = useRef<number[]>([]);
  // Çipe basıldığında programatik kaydırma sırasında scroll-spy'ı kilitler
  const spyLock = useRef(false);
  const spyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (spyTimer.current) clearTimeout(spyTimer.current); }, []);

  const sections = (type === "hajj" ? hajjData : umrahData) as unknown as Section[];
  const accent = type === "hajj" ? theme.brand.gold : theme.brand.emerald;
  const totalSteps = useMemo(() => sections.reduce((s, sec) => s + sec.data.length, 0), [sections]);

  /* Düz liste: aşama başlığı + adımlar (tek bir yolculuk rayı) */
  const flat = useMemo(() => {
    const items: { kind: "phase" | "step"; phaseIndex: number; section?: Section; step?: Step; stepIndex?: number }[] = [];
    sections.forEach((sec, pIdx) => {
      items.push({ kind: "phase", phaseIndex: pIdx, section: sec });
      sec.data.forEach((st, sIdx) => items.push({ kind: "step", phaseIndex: pIdx, step: st, stepIndex: sIdx }));
    });
    return items;
  }, [sections]);

  const centerChip = (i: number) => {
    const x = chipX.current[i];
    if (x != null) chipsRef.current?.scrollTo({ x: Math.max(0, x - 60), animated: true });
  };

  const releaseSpy = () => {
    spyLock.current = false;
    if (spyTimer.current) {
      clearTimeout(spyTimer.current);
      spyTimer.current = null;
    }
  };

  const switchType = (t: GuideType) => {
    if (t === type) return;
    triggerHaptic();
    releaseSpy();
    phaseY.current = [];
    chipX.current = [];
    setActivePhase(0);
    setType(t);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    chipsRef.current?.scrollTo({ x: 0, animated: false });
  };

  const jumpToPhase = (i: number) => {
    triggerHaptic();
    // Animasyon boyunca scroll-spy'ı kilitle (aktif aşama aradaki bölümlere zıplamasın)
    spyLock.current = true;
    if (spyTimer.current) clearTimeout(spyTimer.current);
    spyTimer.current = setTimeout(() => { spyLock.current = false; }, 600);
    setActivePhase(i);
    centerChip(i);
    scrollRef.current?.scrollTo({ y: Math.max(0, (phaseY.current[i] ?? 0) - 8), animated: true });
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (spyLock.current) return;
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const y = contentOffset.y;
    let idx = 0;
    // Sayfanın en altındaysak son aşamayı aktif say (kısa son bölümlerde geri düşmeyi önler)
    if (y + layoutMeasurement.height >= contentSize.height - 4) {
      idx = sections.length - 1;
    } else {
      const ys = phaseY.current;
      for (let i = 0; i < ys.length; i++) if (ys[i] != null && ys[i] - 80 <= y) idx = i;
    }
    if (idx !== activePhase) {
      setActivePhase(idx);
      centerChip(idx);
    }
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.ui.level1 }]}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={router.back} style={[styles.iconBtn, { backgroundColor: theme.ui.level2 }]} activeOpacity={0.7}>
          <IconSymbol family="Ionicons" name="arrow-back" size={20} color={accent} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text allowFontScaling={false} style={[styles.headerTitle, { color: theme.text.level1 }]}>Hac & Umre Rehberi</Text>
          <Text allowFontScaling={false} style={[styles.headerSub, { color: theme.text.level4 }]}>Menasik yolculuğu</Text>
        </View>
        <View style={[styles.iconBtn, { backgroundColor: theme.ui.level2 }]}>
          <IconSymbol family="FontAwesome6" name="kaaba" size={15} color={accent} />
        </View>
      </View>

      {/* ── Hac / Umre Geçişi ── */}
      <View style={[styles.segment, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}>
        {(["hajj", "umrah"] as GuideType[]).map((t) => {
          const active = t === type;
          const c = t === "hajj" ? theme.brand.gold : theme.brand.emerald;
          return (
            <TouchableOpacity
              key={t}
              onPress={() => switchType(t)}
              activeOpacity={0.85}
              style={[styles.segmentBtn, active && { backgroundColor: c + "1f", borderColor: c + "66" }]}
            >
              <IconSymbol
                family={t === "hajj" ? "FontAwesome6" : "FontAwesome5"}
                name={t === "hajj" ? "kaaba" : "mosque"}
                size={14}
                color={active ? c : theme.text.level4}
              />
              <Text allowFontScaling={false} style={[styles.segmentText, { color: active ? c : theme.text.level4, fontWeight: active ? "800" : "600" }]}>
                {t === "hajj" ? "Hac" : "Umre"}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* ── Aşama Navigasyonu (yol haritası) ── */}
      <View style={styles.chipsWrap}>
        <ScrollView ref={chipsRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsContent}>
          {sections.map((sec, i) => {
            const active = i === activePhase;
            return (
              <TouchableOpacity
                key={sec.sectionId}
                onLayout={(e: LayoutChangeEvent) => (chipX.current[i] = e.nativeEvent.layout.x)}
                onPress={() => jumpToPhase(i)}
                activeOpacity={0.85}
                style={[styles.chip, active ? { backgroundColor: accent, borderColor: accent } : { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}
              >
                <View style={[styles.chipNum, { backgroundColor: active ? theme.ui.level1 + "33" : accent + "22" }]}>
                  <Text allowFontScaling={false} style={[styles.chipNumText, { color: active ? theme.ui.level1 : accent }]}>{i + 1}</Text>
                </View>
                <Text allowFontScaling={false} numberOfLines={1} style={[styles.chipText, { color: active ? theme.ui.level1 : theme.text.level3, maxWidth: 130 }]}>
                  {shortPhase(sec.title)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* ── Yolculuk ── */}
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        onMomentumScrollEnd={releaseSpy}
        onScrollEndDrag={releaseSpy}
        scrollEventThrottle={16}
        contentContainerStyle={styles.content}
      >
        {/* Hero */}
        <View style={[styles.hero, { backgroundColor: accent + "12", borderColor: accent + "30" }]}>
          <View style={[styles.heroIcon, { backgroundColor: accent + "1f" }]}>
            <IconSymbol family={type === "hajj" ? "FontAwesome6" : "FontAwesome5"} name={type === "hajj" ? "kaaba" : "mosque"} size={24} color={accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text allowFontScaling={false} style={[styles.heroTitle, { color: theme.text.level1 }]}>
              {type === "hajj" ? "Hac Menasiki" : "Umre Menasiki"}
            </Text>
            <Text allowFontScaling={false} style={[styles.heroDesc, { color: theme.text.level3 }]}>
              {type === "hajj"
                ? "İhrama girişten veda tavafına kadar tüm aşamalar, dua ve fıkhi açıklamalarıyla."
                : "İhram, tavaf, sa'y ve tıraş; her adım dua ve fıkhi açıklamalarıyla."}
            </Text>
            <View style={styles.heroStats}>
              <View style={[styles.heroPill, { backgroundColor: accent + "1a" }]}>
                <Text allowFontScaling={false} style={[styles.heroPillText, { color: accent }]}>{sections.length} aşama</Text>
              </View>
              <View style={[styles.heroPill, { backgroundColor: accent + "1a" }]}>
                <Text allowFontScaling={false} style={[styles.heroPillText, { color: accent }]}>{totalSteps} adım</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Yolculuk rayı: aşamalar + adımlar */}
        {flat.map((item, idx) => {
          const isFirst = idx === 0;
          const isLast = idx === flat.length - 1;
          return (
            <View
              key={item.kind === "phase" ? `${type}-p-${item.phaseIndex}` : `${type}-s-${item.phaseIndex}-${item.stepIndex}`}
              style={styles.row}
              onLayout={item.kind === "phase" ? (e: LayoutChangeEvent) => (phaseY.current[item.phaseIndex] = e.nativeEvent.layout.y) : undefined}
            >
              {/* Sol ray */}
              <View style={styles.rail}>
                <View style={[styles.railLine, { backgroundColor: isFirst ? "transparent" : accent + "55", height: 16 }]} />
                {item.kind === "phase" ? (
                  <View style={[styles.phaseNode, { backgroundColor: accent, borderColor: accent }]}>
                    <Text allowFontScaling={false} style={[styles.phaseNodeText, { color: theme.ui.level1 }]}>{item.phaseIndex + 1}</Text>
                  </View>
                ) : (
                  <View style={[styles.stepNode, { backgroundColor: theme.ui.level2, borderColor: accent }]}>
                    <IconSymbol family="Ionicons" name="location" size={12} color={accent} />
                  </View>
                )}
                <View style={[styles.railLine, { backgroundColor: isLast ? "transparent" : accent + "55", flex: 1, minHeight: 16 }]} />
              </View>

              {/* Sağ içerik */}
              <View style={styles.rowContent}>
                {item.kind === "phase" ? (
                  <View style={[styles.phaseHeader, { backgroundColor: accent + "12", borderColor: accent + "30" }]}>
                    <Text allowFontScaling={false} style={[styles.phaseLabel, { color: accent }]}>
                      {item.phaseIndex + 1}. AŞAMA
                    </Text>
                    <Text allowFontScaling={false} style={[styles.phaseTitle, { color: theme.text.level1 }]}>
                      {shortPhase(item.section!.title)}
                    </Text>
                    <Text allowFontScaling={false} style={[styles.phaseDesc, { color: theme.text.level3 }]}>
                      {item.section!.description}
                    </Text>
                    <View style={[styles.phaseCount, { backgroundColor: accent + "1a" }]}>
                      <Text allowFontScaling={false} style={[styles.phaseCountText, { color: accent }]}>{item.section!.data.length} adım</Text>
                    </View>
                  </View>
                ) : (
                  <StepCard step={item.step!} index={item.stepIndex!} accent={accent} theme={theme} />
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
};

export default HajjUmrahGuide;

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
  headerCenter: { alignItems: "center" },
  headerTitle: { fontSize: 17, fontWeight: "800", letterSpacing: 0.3 },
  headerSub: { fontSize: 11, marginTop: 2 },

  /* Segment */
  segment: { flexDirection: "row", marginHorizontal: 16, padding: 4, borderRadius: 14, borderWidth: 1, gap: 4 },
  segmentBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingVertical: 9, borderRadius: 11, borderWidth: 1, borderColor: "transparent" },
  segmentText: { fontSize: 14 },

  /* Aşama chip'leri */
  chipsWrap: { marginTop: 10 },
  chipsContent: { paddingHorizontal: 16, gap: 7 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 20, borderWidth: 1, paddingLeft: 5, paddingRight: 11, paddingVertical: 4 },
  chipNum: { width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  chipNumText: { fontSize: 10, fontWeight: "900" },
  chipText: { fontSize: 11.5, fontWeight: "700" },

  /* İçerik */
  content: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 50 },

  /* Hero */
  hero: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 18, borderWidth: 1, padding: 14, marginBottom: 14 },
  heroIcon: { width: 52, height: 52, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  heroTitle: { fontSize: 17, fontWeight: "800", letterSpacing: 0.2 },
  heroDesc: { fontSize: 12, lineHeight: 17, marginTop: 3 },
  heroStats: { flexDirection: "row", gap: 6, marginTop: 8 },
  heroPill: { borderRadius: 8, paddingHorizontal: 9, paddingVertical: 4 },
  heroPillText: { fontSize: 10.5, fontWeight: "800" },

  /* Yolculuk rayı */
  row: { flexDirection: "row" },
  rail: { width: 36, alignItems: "center" },
  railLine: { width: 2.5, borderRadius: 2 },
  phaseNode: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, alignItems: "center", justifyContent: "center", zIndex: 1 },
  phaseNodeText: { fontSize: 13, fontWeight: "900" },
  stepNode: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: "center", justifyContent: "center", zIndex: 1 },
  rowContent: { flex: 1, paddingLeft: 10, paddingBottom: 12 },

  /* Aşama başlığı */
  phaseHeader: { borderRadius: 16, borderWidth: 1, padding: 14 },
  phaseLabel: { fontSize: 10, fontWeight: "900", letterSpacing: 0.8 },
  phaseTitle: { fontSize: 15, fontWeight: "800", letterSpacing: 0.2, marginTop: 3 },
  phaseDesc: { fontSize: 12, lineHeight: 17, marginTop: 4 },
  phaseCount: { alignSelf: "flex-start", borderRadius: 8, paddingHorizontal: 9, paddingVertical: 3, marginTop: 8 },
  phaseCountText: { fontSize: 10, fontWeight: "800" },

  /* Adım kartı */
  stepCard: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  stepHeader: { flexDirection: "row", alignItems: "center", gap: 10, padding: 13 },
  stepTitleRow: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  stepIndex: { fontSize: 14, fontWeight: "900" },
  stepTitle: { fontSize: 14, fontWeight: "700", lineHeight: 19, flex: 1 },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  statusBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  statusText: { fontSize: 10, fontWeight: "700" },

  stepBody: { paddingHorizontal: 13, paddingBottom: 13, gap: 11 },
  divider: { height: 1, width: "100%" },
  infoWrap: { gap: 6 },
  infoItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  infoText: { fontSize: 12, flex: 1, lineHeight: 17 },
  details: { fontSize: 13, lineHeight: 21 },

  /* Dua */
  duaBox: { borderRadius: 14, borderWidth: 1, padding: 13, gap: 8 },
  duaTypeBadge: { flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start", borderRadius: 8, paddingHorizontal: 9, paddingVertical: 3 },
  duaType: { fontSize: 11, fontWeight: "800" },
  duaArabic: { fontSize: 20, lineHeight: 36, textAlign: "right", writingDirection: "rtl" },
  duaPron: { fontSize: 13, fontWeight: "600", fontStyle: "italic", lineHeight: 19 },
  duaTrans: { fontSize: 13, lineHeight: 20 },
});
