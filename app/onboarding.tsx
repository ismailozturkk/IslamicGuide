import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import { useSettings } from "@/context/SettingsContext";
import { useHaptics } from "@/hooks/useHaptics";
import { useTheme } from "@/hooks/useTheme";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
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
  FadeIn,
  FadeOut,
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

type LangCode = "tr" | "en" | "ar" | "id" | "ur" | "bn" | "fa" | "fr";

type Language = {
  code: LangCode;
  flag: string;
  native: string;
  label: string;
};

// ─── Data ────────────────────────────────────────────────────────────────────

const LANGUAGES: Language[] = [
  { code: "tr", flag: "🇹🇷", native: "Türkçe",           label: "Türkçe" },
  { code: "en", flag: "🇬🇧", native: "English",          label: "İngilizce" },
  { code: "ar", flag: "🇸🇦", native: "العربية",          label: "Arapça" },
  { code: "id", flag: "🇮🇩", native: "Bahasa Indonesia", label: "Endonezce" },
  { code: "ur", flag: "🇵🇰", native: "اردو",             label: "Urduca" },
  { code: "bn", flag: "🇧🇩", native: "বাংলা",            label: "Bengalce" },
  { code: "fa", flag: "🇮🇷", native: "فارسی",            label: "Farsça" },
  { code: "fr", flag: "🇫🇷", native: "Français",         label: "Fransızca" },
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

// ─── Language Card ────────────────────────────────────────────────────────────

function LangCard({
  lang,
  selected,
  accent,
  onPress,
}: {
  lang: Language;
  selected: boolean;
  accent: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.langCard,
        { borderColor: selected ? accent : theme.ui.level3, backgroundColor: theme.ui.level2 },
        selected && { backgroundColor: `${accent}12` },
        pressed && { opacity: 0.7 },
      ]}
    >
      {selected && (
        <View style={[styles.langCheckBadge, { backgroundColor: accent }]}>
          <IconSymbol family="Ionicons" name="checkmark" size={9} color="#fff" />
        </View>
      )}
      <Text style={styles.langFlag}>{lang.flag}</Text>
      <Text
        style={[styles.langNative, { color: selected ? accent : theme.text.level1 }]}
        numberOfLines={1}
      >
        {lang.native}
      </Text>
      <Text style={[styles.langLabel, { color: theme.text.level4 }]} numberOfLines={1}>
        {lang.label}
      </Text>
    </Pressable>
  );
}

// ─── Feature Chip ─────────────────────────────────────────────────────────────

function FeatureChip({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.chip, { backgroundColor: `${color}15`, borderColor: `${color}30` }]}>
      <View style={[styles.chipDot, { backgroundColor: color }]} />
      <Text style={[styles.chipText, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

// ─── Slide Item ───────────────────────────────────────────────────────────────

function SlideItem({
  item,
  width,
  activeColor,
}: {
  item: OnboardingSlide;
  width: number;
  activeColor: string;
}) {
  const theme = useTheme();

  return (
    <View style={[styles.slide, { width }]}>
      {/* Visual */}
      <View style={styles.visualWrap}>
        <View style={[styles.orbitOuter, { borderColor: `${activeColor}20` }]} />
        <View style={[styles.orbitMiddle, { borderColor: `${activeColor}38` }]} />
        <View style={[styles.iconHalo, { backgroundColor: `${activeColor}14` }]}>
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: theme.ui.level2, borderColor: `${activeColor}50` },
            ]}
          >
            <IconSymbol
              family={item.family}
              name={item.icon}
              size={54}
              color={activeColor}
            />
          </View>
        </View>
      </View>

      {/* Copy */}
      <View style={styles.copyWrap}>
        <View style={[styles.eyebrowChip, { backgroundColor: `${activeColor}15`, borderColor: `${activeColor}28` }]}>
          <Text style={[styles.eyebrow, { color: activeColor }]}>{item.eyebrow}</Text>
        </View>
        <Text style={[styles.title, { color: theme.text.level1 }]}>{item.title}</Text>
        <Text style={[styles.body, { color: theme.text.level3 }]}>{item.body}</Text>

        <View style={styles.chipsRow}>
          {item.chips.map((chip) => (
            <FeatureChip key={chip} label={chip} color={activeColor} />
          ))}
        </View>
      </View>
    </View>
  );
}

// ─── Language Step ─────────────────────────────────────────────────────────────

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
      {/* Header */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <Image
            source={require("../assets/images/android-icon-foreground.png")}
            style={styles.brandLogo}
          />
          <View>
            <Text style={[styles.brandTitle, { color: theme.text.level1 }]}>
              İslam Rehberi
            </Text>
            <Text style={[styles.brandSub, { color: theme.text.level4 }]}>
              Huzura Yolculuk
            </Text>
          </View>
        </View>
      </View>

      {/* Title */}
      <View style={styles.langHeader}>
        <Text style={[styles.langHeadTitle, { color: theme.text.level1 }]}>
          Dilinizi seçin
        </Text>
        <Text style={[styles.langHeadSub, { color: theme.text.level4 }]}>
          Choose your language
        </Text>
      </View>

      {/* Grid */}
      <View style={styles.langGrid}>
        {LANGUAGES.map((lang) => (
          <LangCard
            key={lang.code}
            lang={lang}
            selected={selectedLang === lang.code}
            accent={accent}
            onPress={() => {
              triggerSelection();
              onSelect(lang.code);
            }}
          />
        ))}
      </View>

      {/* CTA */}
      <View style={styles.langFooter}>
        <Pressable
          disabled={isCompleting}
          onPress={() => {
            triggerHaptic();
            onContinue();
          }}
          style={({ pressed }) => [
            styles.primaryButton,
            { backgroundColor: accent, shadowColor: accent, opacity: pressed ? 0.82 : 1 },
          ]}
        >
          <Text style={[styles.primaryButtonText, { color: theme.ui.level1 }]}>
            Devam Et
          </Text>
          <IconSymbol family="Ionicons" name="arrow-forward" size={20} color={theme.ui.level1} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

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
      <RamadanPattern opacity={0.18} />

      {step === "language" ? (
        <Animated.View
          key="lang"
          entering={FadeIn.duration(320)}
          exiting={FadeOut.duration(180)}
          style={styles.flex1}
        >
          <LinearGradient
            colors={[`${theme.brand.emerald}18`, "transparent"]}
            style={StyleSheet.absoluteFill}
          />
          <LanguageStep
            selectedLang={selectedLang}
            onSelect={setSelectedLang}
            onContinue={handleLangContinue}
            isCompleting={isCompleting}
          />
        </Animated.View>
      ) : (
        <Animated.View
          key="slides"
          entering={FadeIn.delay(120).duration(320)}
          style={styles.flex1}
        >
          <LinearGradient
            colors={[`${activeColor}1C`, "transparent", `${theme.ui.level1}F0`]}
            locations={[0, 0.45, 1]}
            style={StyleSheet.absoluteFill}
          />

          <SafeAreaView style={styles.safeArea}>
            {/* Header */}
            <View style={styles.topBar}>
              <View style={styles.brandRow}>
                <Image
                  source={require("../assets/images/android-icon-foreground.png")}
                  style={styles.brandLogo}
                />
                <View>
                  <Text style={[styles.brandTitle, { color: theme.text.level1 }]}>
                    İslam Rehberi
                  </Text>
                  <Text style={[styles.brandSub, { color: theme.text.level4 }]}>
                    Huzura Yolculuk
                  </Text>
                </View>
              </View>

              <Pressable
                disabled={isCompleting}
                onPress={finishOnboarding}
                style={({ pressed }) => [
                  styles.skipButton,
                  {
                    borderColor: theme.ui.level4,
                    opacity: pressed || isCompleting ? 0.55 : 1,
                  },
                ]}
              >
                <Text style={[styles.skipText, { color: theme.text.level3 }]}>Atla</Text>
              </Pressable>
            </View>

            {/* Slides */}
            <FlatList
              ref={listRef}
              data={SLIDES}
              keyExtractor={(item) => item.key}
              horizontal
              pagingEnabled
              bounces={false}
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={handleScrollEnd}
              renderItem={({ item }) => (
                <SlideItem
                  item={item}
                  width={width}
                  activeColor={theme.brand[item.accent]}
                />
              )}
            />

            {/* Footer */}
            <View style={styles.footer}>
              {/* Pagination */}
              <View style={styles.pagination}>
                {SLIDES.map((slide, index) => {
                  const isActive = index === activeIndex;
                  return (
                    <View
                      key={slide.key}
                      style={[
                        styles.dot,
                        {
                          width: isActive ? 28 : 8,
                          backgroundColor: isActive ? activeColor : theme.ui.level4,
                        },
                      ]}
                    />
                  );
                })}
              </View>

              {/* CTA */}
              <Pressable
                disabled={isCompleting}
                onPress={goNext}
                style={({ pressed }) => [
                  styles.primaryButton,
                  {
                    backgroundColor: activeColor,
                    shadowColor: activeColor,
                    opacity: pressed || isCompleting ? 0.8 : 1,
                  },
                ]}
              >
                <Text style={[styles.primaryButtonText, { color: theme.ui.level1 }]}>
                  {isLastSlide ? "Başla" : "Devam"}
                </Text>
                <IconSymbol
                  family="Ionicons"
                  name={isLastSlide ? "checkmark" : "arrow-forward"}
                  size={20}
                  color={theme.ui.level1}
                />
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

  // Header
  topBar: {
    minHeight: 60,
    paddingHorizontal: 20,
    paddingTop: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandLogo: { width: 40, height: 40 },
  brandTitle: { fontSize: 15, fontWeight: "800" },
  brandSub: { fontSize: 11, fontWeight: "600", marginTop: 1 },
  skipButton: {
    height: 34,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  skipText: { fontSize: 13, fontWeight: "700" },

  // Language step
  langHeader: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 20,
    gap: 4,
  },
  langHeadTitle: { fontSize: 28, fontWeight: "900", lineHeight: 34 },
  langHeadSub: { fontSize: 14, fontWeight: "500" },
  langGrid: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 16,
    gap: 10,
    alignContent: "flex-start",
  },
  langCard: {
    width: "47.5%",
    borderRadius: 16,
    borderWidth: 1.5,
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 4,
    position: "relative",
  },
  langCheckBadge: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  langFlag: { fontSize: 28, lineHeight: 36 },
  langNative: { fontSize: 15, fontWeight: "800", marginTop: 2 },
  langLabel: { fontSize: 11, fontWeight: "600" },
  langFooter: {
    paddingHorizontal: 20,
    paddingBottom: 18,
    paddingTop: 14,
  },

  // Slide
  slide: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: "center",
  },
  visualWrap: {
    height: 230,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  orbitOuter: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 1,
    borderStyle: "dashed",
  },
  orbitMiddle: {
    position: "absolute",
    width: 158,
    height: 158,
    borderRadius: 79,
    borderWidth: 1,
  },
  iconHalo: {
    width: 124,
    height: 124,
    borderRadius: 62,
    alignItems: "center",
    justifyContent: "center",
  },
  iconCircle: {
    width: 98,
    height: 98,
    borderRadius: 30,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  copyWrap: { gap: 10 },
  eyebrowChip: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  eyebrow: { fontSize: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.5 },
  title: { fontSize: 26, lineHeight: 33, fontWeight: "900" },
  body: { fontSize: 14, lineHeight: 21, fontWeight: "500" },
  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 2 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipDot: { width: 5, height: 5, borderRadius: 3 },
  chipText: { fontSize: 12, fontWeight: "700" },

  // Footer
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 18,
    gap: 16,
  },
  pagination: {
    height: 10,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  dot: { height: 8, borderRadius: 4 },
  primaryButton: {
    height: 56,
    borderRadius: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.24,
    shadowRadius: 22,
    elevation: 6,
  },
  primaryButtonText: { fontSize: 16, fontWeight: "900" },
});
