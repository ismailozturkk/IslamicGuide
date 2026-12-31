import { trUpper } from "@/utils/turkishText";
import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import { useSettings } from "@/context/SettingsContext";
import { useHaptics } from "@/hooks/useHaptics";
import { useTheme } from "@/hooks/useTheme";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  FlatList,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

// ─── Types ───────────────────────────────────────────────────────────────────

type AccentKey = "gold" | "emerald" | "cyan" | "purple";

type OnboardingSlide = {
  key: string;
  eyebrow: string;
  title: string;
  body: string;
  family: "Ionicons" | "MaterialCommunityIcons" | "FontAwesome6";
  icon: string;
  accent: AccentKey;
  chips: string[];
};

type LangCode = "tr" | "en";

type Language = {
  code: LangCode;
  flag: string;
  native: string;
  label: string;
};

// ─── Data ────────────────────────────────────────────────────────────────────

const LANGUAGES: Language[] = [
  { code: "tr", flag: "🇹🇷", native: "Türkçe",  label: "Türkçe" },
  { code: "en", flag: "🇬🇧", native: "English", label: "İngilizce" },
];

const SLIDES: OnboardingSlide[] = [
  {
    key: "prayer",
    eyebrow: "Namaz & Kıble",
    title: "Vakitleri yakala,\nnamazını takip et.",
    body: "14 farklı hesap yöntemiyle konumuna özel vakitler. Kaza takibi ve kıble pusulası tek ekranda.",
    family: "Ionicons",
    icon: "time-outline",
    accent: "emerald",
    chips: ["Konum bazlı vakit", "Kaza takibi", "Kıble pusulası"],
  },
  {
    key: "quran",
    eyebrow: "Kur'an Deneyimi",
    title: "Mushaf'tan Elif-Ba'ya\ntam okuma platformu.",
    body: "114 sure, 30 cüz, 604 sayfalık Mushaf. Elif-Ba akademisiyle harfleri öğren, ayet favorile.",
    family: "MaterialCommunityIcons",
    icon: "book-open-variant-outline",
    accent: "gold",
    chips: ["Mushaf & Sure & Cüz", "Elif-Ba akademisi", "Ayet favorileri"],
  },
  {
    key: "tools",
    eyebrow: "Araçlar & Hesaplar",
    title: "Zikir, Esma, Zekat\nve çok daha fazlası.",
    body: "Tesbih sayacı, 99 güzel isim, günlük hadis, zekat hesaplama ve yakın camiler.",
    family: "FontAwesome6",
    icon: "kaaba",
    accent: "cyan",
    chips: ["Tesbih & Zikir", "Zekat hesaplama", "Yakın camiler"],
  },
  {
    key: "community",
    eyebrow: "Topluluk & Asistan",
    title: "Birlikte dua et,\nanında cevap al.",
    body: "Topluluk dua istekleri, ayet görsel paylaşımı ve yapay zeka destekli İslam asistanı.",
    family: "Ionicons",
    icon: "sparkles-outline",
    accent: "purple",
    chips: ["Topluluk duaları", "Ayet paylaşımı", "AI asistanı"],
  },
];

// ─── Yüzen / parlayan madalyon ────────────────────────────────────────────────

function Medallion({
  item,
  color,
  theme,
}: {
  item: OnboardingSlide;
  color: string;
  theme: any;
}) {
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = withRepeat(
      withTiming(1, { duration: 2800, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [t]);

  const floatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -10 * t.value }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.35 + 0.4 * t.value,
    transform: [{ scale: 0.92 + 0.12 * t.value }],
  }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.5 - 0.25 * t.value,
    transform: [{ scale: 1 + 0.18 * t.value }],
  }));

  return (
    <View style={styles.visualWrap}>
      {/* Arka parıltı */}
      <Animated.View style={[styles.medGlow, glowStyle, { backgroundColor: color }]} />
      {/* Genişleyen halka */}
      <Animated.View style={[styles.medRing, ringStyle, { borderColor: color }]} />

      <Animated.View style={floatStyle}>
        <View style={[styles.medallion, { shadowColor: color }]}>
          <LinearGradient
            colors={[color, `${color}D0`]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Cam parlaması */}
          <LinearGradient
            colors={["#FFFFFF40", "transparent"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.8, y: 0.9 }}
            style={StyleSheet.absoluteFill}
          />
          <IconSymbol family={item.family} name={item.icon} size={52} color="#FFFFFF" />
        </View>
      </Animated.View>
    </View>
  );
}

// ─── Özellik çipi ─────────────────────────────────────────────────────────────

function FeatureChip({ label, color, theme }: { label: string; color: string; theme: any }) {
  return (
    <View style={[styles.chip, { backgroundColor: theme.ui.level2, borderColor: `${color}33` }]}>
      <IconSymbol family="Ionicons" name="checkmark-circle" size={14} color={color} />
      <Text allowFontScaling={false} style={[styles.chipText, { color: theme.text.level2 }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

// ─── Slayt ────────────────────────────────────────────────────────────────────

function SlideItem({
  item,
  width,
  color,
  isActive,
  theme,
}: {
  item: OnboardingSlide;
  width: number;
  color: string;
  isActive: boolean;
  theme: any;
}) {
  return (
    <View style={[styles.slide, { width }]}>
      {/* Tam ekran renk gradyanı (slaytla birlikte kayar) */}
      <LinearGradient
        colors={[`${color}2E`, `${color}12`, "transparent"]}
        locations={[0, 0.4, 0.92]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      {/* Dekoratif ışık küreleri */}
      <View style={[styles.blob, styles.blobA, { backgroundColor: `${color}22` }]} pointerEvents="none" />
      <View style={[styles.blob, styles.blobB, { backgroundColor: `${color}18` }]} pointerEvents="none" />

      <View style={styles.slideInner}>
        <Medallion item={item} color={color} theme={theme} />

        {/* Metin — aktif olunca yumuşak giriş */}
        <Animated.View
          key={isActive ? "on" : "off"}
          entering={isActive ? FadeInDown.duration(460).springify().damping(16) : undefined}
          style={styles.copyWrap}
        >
          <View style={[styles.eyebrowChip, { backgroundColor: `${color}18`, borderColor: `${color}33` }]}>
            <View style={[styles.eyebrowDot, { backgroundColor: color }]} />
            <Text allowFontScaling={false} style={[styles.eyebrow, { color }]}>{trUpper(item.eyebrow)}</Text>
          </View>

          <Text allowFontScaling={false} style={[styles.title, { color: theme.text.level1 }]}>{item.title}</Text>
          <Text allowFontScaling={false} style={[styles.body, { color: theme.text.level3 }]}>{item.body}</Text>

          <View style={styles.chipsRow}>
            {item.chips.map((chip) => (
              <FeatureChip key={chip} label={chip} color={color} theme={theme} />
            ))}
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

// ─── Dil kartı ────────────────────────────────────────────────────────────────

function LangCard({
  lang,
  selected,
  accent,
  onPress,
  theme,
}: {
  lang: Language;
  selected: boolean;
  accent: string;
  onPress: () => void;
  theme: any;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.langCard,
        { borderColor: selected ? accent : theme.ui.level3, backgroundColor: selected ? `${accent}14` : theme.ui.level2 },
        pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] },
      ]}
    >
      <View style={[styles.langFlagWrap, { backgroundColor: selected ? `${accent}22` : theme.ui.level3 }]}>
        <Text style={styles.langFlag}>{lang.flag}</Text>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text allowFontScaling={false} style={[styles.langNative, { color: selected ? accent : theme.text.level1 }]} numberOfLines={1}>
          {lang.native}
        </Text>
        <Text allowFontScaling={false} style={[styles.langLabel, { color: theme.text.level4 }]} numberOfLines={1}>
          {lang.label}
        </Text>
      </View>
      <View
        style={[
          styles.langRadio,
          selected ? { backgroundColor: accent, borderColor: accent } : { borderColor: theme.ui.level4 },
        ]}
      >
        {selected && <IconSymbol family="Ionicons" name="checkmark" size={11} color={theme.ui.level1} />}
      </View>
    </Pressable>
  );
}

// ─── Dil adımı ────────────────────────────────────────────────────────────────

function LanguageStep({
  selectedLang,
  onSelect,
  onContinue,
  isCompleting,
}: {
  selectedLang: LangCode;
  onSelect: (code: LangCode) => void;
  onContinue: () => void;
  isCompleting: boolean;
}) {
  const theme = useTheme();
  const { triggerHaptic, triggerSelection } = useHaptics();
  const accent = theme.brand.emerald;

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Marka + Arapça selam */}
      <Animated.View entering={FadeInDown.duration(420)} style={styles.langHero}>
        <View style={[styles.langLogoRing, { borderColor: `${accent}40`, backgroundColor: `${accent}14` }]}>
          <Image source={require("../assets/images/android-icon-foreground.png")} style={styles.langLogo} />
        </View>
        <Text allowFontScaling={false} style={[styles.arabicHi, { color: accent }]}>السَّلَامُ عَلَيْكُمْ</Text>
        <Text allowFontScaling={false} style={[styles.brandTitle, { color: theme.text.level1 }]}>İslam Rehberi’ne Hoş Geldiniz</Text>
        <Text allowFontScaling={false} style={[styles.brandSub, { color: theme.text.level4 }]}>Huzura yolculuğunuz burada başlıyor</Text>
      </Animated.View>

      {/* Başlık */}
      <View style={styles.langHeader}>
        <Text allowFontScaling={false} style={[styles.langHeadTitle, { color: theme.text.level1 }]}>Dilinizi seçin</Text>
        <Text allowFontScaling={false} style={[styles.langHeadSub, { color: theme.text.level4 }]}>Choose your language · اختر لغتك</Text>
      </View>

      {/* Liste */}
      <FlatList
        data={LANGUAGES}
        keyExtractor={(l) => l.code}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.langGrid}
        columnWrapperStyle={{ gap: 10 }}
        numColumns={2}
        renderItem={({ item: lang }) => (
          <LangCard
            lang={lang}
            selected={selectedLang === lang.code}
            accent={accent}
            theme={theme}
            onPress={() => {
              triggerSelection();
              onSelect(lang.code);
            }}
          />
        )}
      />

      {/* CTA */}
      <View style={styles.langFooter}>
        <Pressable
          disabled={isCompleting}
          onPress={() => {
            triggerHaptic();
            onContinue();
          }}
          style={({ pressed }) => [styles.primaryButton, { shadowColor: accent, opacity: pressed ? 0.9 : 1 }]}
        >
          <LinearGradient
            colors={[accent, `${accent}D0`]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <Text allowFontScaling={false} style={[styles.primaryButtonText, { color: theme.ui.level1 }]}>Devam Et</Text>
          <IconSymbol family="Ionicons" name="arrow-forward" size={20} color={theme.ui.level1} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

// ─── Ana ekran ────────────────────────────────────────────────────────────────

export default function OnboardingScreen() {
  const theme = useTheme();
  const { updateSetting } = useSettings();
  const { triggerHaptic, triggerSelection } = useHaptics();
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<OnboardingSlide>>(null);

  const [step, setStep] = useState<"language" | "slides">("language");
  const [selectedLang, setSelectedLang] = useState<LangCode>("tr");
  const [activeIndex, setActiveIndex] = useState(0);
  const [isCompleting, setIsCompleting] = useState(false);

  const activeSlide = SLIDES[activeIndex];
  const activeColor = theme.brand[activeSlide.accent];
  const isLastSlide = activeIndex === SLIDES.length - 1;

  const finishOnboarding = async () => {
    if (isCompleting) return;
    setIsCompleting(true);
    triggerHaptic("medium");
    await updateSetting("isFirstLaunch", false);
    router.replace("/");
  };

  const handleLangContinue = async () => {
    await updateSetting("language", selectedLang);
    setStep("slides");
  };

  const goNext = () => {
    triggerSelection();
    if (isLastSlide) {
      finishOnboarding();
      return;
    }
    listRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true });
  };

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const nextIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    setActiveIndex(Math.min(Math.max(nextIndex, 0), SLIDES.length - 1));
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.ui.level1 }]}>
      <RamadanPattern opacity={0.16} />

      {step === "language" ? (
        <Animated.View key="lang" entering={FadeIn.duration(320)} exiting={FadeOut.duration(180)} style={styles.flex1}>
          <LinearGradient
            colors={[`${theme.brand.emerald}22`, "transparent"]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <LanguageStep
            selectedLang={selectedLang}
            onSelect={setSelectedLang}
            onContinue={handleLangContinue}
            isCompleting={isCompleting}
          />
        </Animated.View>
      ) : (
        <Animated.View key="slides" entering={FadeIn.delay(100).duration(320)} style={styles.flex1}>
          <SafeAreaView style={styles.safeArea}>
            {/* Header */}
            <View style={styles.topBar}>
              <View style={styles.brandRow}>
                <Image source={require("../assets/images/android-icon-foreground.png")} style={styles.brandLogoSm} />
                <Text allowFontScaling={false} style={[styles.brandTitleSm, { color: theme.text.level1 }]}>İslam Rehberi</Text>
              </View>

              <Pressable
                disabled={isCompleting}
                onPress={finishOnboarding}
                style={({ pressed }) => [
                  styles.skipButton,
                  { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3, opacity: pressed || isCompleting ? 0.55 : 1 },
                ]}
              >
                <Text allowFontScaling={false} style={[styles.skipText, { color: theme.text.level3 }]}>Atla</Text>
                <IconSymbol family="Ionicons" name="chevron-forward" size={13} color={theme.text.level4} />
              </Pressable>
            </View>

            {/* Slaytlar */}
            <FlatList
              ref={listRef}
              data={SLIDES}
              keyExtractor={(item) => item.key}
              horizontal
              pagingEnabled
              bounces={false}
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={handleScrollEnd}
              renderItem={({ item, index }) => (
                <SlideItem
                  item={item}
                  width={width}
                  color={theme.brand[item.accent]}
                  isActive={index === activeIndex}
                  theme={theme}
                />
              )}
            />

            {/* Footer */}
            <View style={styles.footer}>
              <View style={styles.pagination}>
                {SLIDES.map((slide, index) => {
                  const isActive = index === activeIndex;
                  return (
                    <View
                      key={slide.key}
                      style={[
                        styles.dot,
                        { width: isActive ? 26 : 8, backgroundColor: isActive ? activeColor : theme.ui.level4 },
                      ]}
                    />
                  );
                })}
              </View>

              <Pressable
                disabled={isCompleting}
                onPress={goNext}
                style={({ pressed }) => [styles.primaryButton, { shadowColor: activeColor, opacity: pressed || isCompleting ? 0.85 : 1 }]}
              >
                <LinearGradient
                  colors={[activeColor, `${activeColor}D0`]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <Text allowFontScaling={false} style={[styles.primaryButtonText, { color: theme.ui.level1 }]}>
                  {isLastSlide ? "Başla" : "Devam"}
                </Text>
                <IconSymbol family="Ionicons" name={isLastSlide ? "checkmark" : "arrow-forward"} size={20} color={theme.ui.level1} />
              </Pressable>
            </View>
          </SafeAreaView>
        </Animated.View>
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  container: { flex: 1, overflow: "hidden" },
  safeArea: { flex: 1 },

  // Header (slaytlar)
  topBar: {
    minHeight: 54,
    paddingHorizontal: 20,
    paddingTop: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  brandLogoSm: { width: 30, height: 30, borderRadius: 9 },
  brandTitleSm: { fontSize: 15, fontWeight: "800" },
  skipButton: {
    height: 34,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 17,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  skipText: { fontSize: 13, fontWeight: "700" },

  // Dil adımı
  langHero: { alignItems: "center", paddingTop: 14, paddingHorizontal: 24, gap: 4 },
  langLogoRing: {
    width: 78,
    height: 78,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  langLogo: { width: 52, height: 52, borderRadius: 14 },
  arabicHi: { fontSize: 22, fontWeight: "700", writingDirection: "rtl", marginTop: 2 },
  brandTitle: { fontSize: 19, fontWeight: "900", textAlign: "center", marginTop: 4 },
  brandSub: { fontSize: 12.5, fontWeight: "600", textAlign: "center" },

  langHeader: { paddingHorizontal: 24, paddingTop: 18, paddingBottom: 12, gap: 3 },
  langHeadTitle: { fontSize: 24, fontWeight: "900", lineHeight: 30 },
  langHeadSub: { fontSize: 13, fontWeight: "500" },
  langGrid: { paddingHorizontal: 16, paddingBottom: 12, gap: 10 },
  langCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingVertical: 11,
    paddingHorizontal: 11,
  },
  langFlagWrap: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  langFlag: { fontSize: 22, lineHeight: 28 },
  langNative: { fontSize: 14.5, fontWeight: "800" },
  langLabel: { fontSize: 11, fontWeight: "600", marginTop: 1 },
  langRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  langFooter: { paddingHorizontal: 20, paddingBottom: 18, paddingTop: 12 },

  // Slayt
  slide: { flex: 1, overflow: "hidden" },
  slideInner: { flex: 1, paddingHorizontal: 26, justifyContent: "center" },
  blob: { position: "absolute", borderRadius: 999 },
  blobA: { width: 260, height: 260, top: -40, right: -70 },
  blobB: { width: 200, height: 200, bottom: 40, left: -60 },

  visualWrap: { height: 220, alignItems: "center", justifyContent: "center", marginBottom: 18 },
  medGlow: { position: "absolute", width: 190, height: 190, borderRadius: 95 },
  medRing: { position: "absolute", width: 150, height: 150, borderRadius: 75, borderWidth: 1.5 },
  medallion: {
    width: 122,
    height: 122,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.45,
    shadowRadius: 26,
    elevation: 12,
  },
  medBadge: {
    position: "absolute",
    top: 30,
    right: 56,
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  copyWrap: { gap: 11 },
  eyebrowChip: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  eyebrowDot: { width: 6, height: 6, borderRadius: 3 },
  eyebrow: { fontSize: 11, fontWeight: "800", letterSpacing: 0.6 },
  title: { fontSize: 27, lineHeight: 34, fontWeight: "900", letterSpacing: -0.3 },
  body: { fontSize: 14.5, lineHeight: 22, fontWeight: "500" },
  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: { fontSize: 12.5, fontWeight: "700" },

  // Footer
  footer: { paddingHorizontal: 20, paddingBottom: 18, paddingTop: 6, gap: 16 },
  pagination: { height: 10, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6 },
  dot: { height: 8, borderRadius: 4 },
  primaryButton: {
    height: 56,
    borderRadius: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    overflow: "hidden",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 20,
    elevation: 6,
  },
  primaryButtonText: { fontSize: 16, fontWeight: "900" },
});
