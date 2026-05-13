import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import { useTheme } from "@/hooks/useTheme";
import { router } from "expo-router";
import React from "react";
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import DhikrScreen from "../screens/DhikrScreen";

const { width } = Dimensions.get("window");
const COL_GAP = 10;
const H_PAD = 14;
const CARD_W = (width - H_PAD * 2 - COL_GAP) / 2;

// ─── Standart kart ────────────────────────────────────────────────────────────

interface ToolCardProps {
  label: string;
  sub: string;
  icon: string;
  family: string;
  color: string;
  route: string;
  theme: any;
}

const ToolCard = ({
  label,
  sub,
  icon,
  family,
  color,
  route,
  theme,
}: ToolCardProps) => (
  <TouchableOpacity
    style={[
      styles.card,
      {
        backgroundColor: theme.ui.level2,
        borderColor: color + "28",
        width: CARD_W,
      },
    ]}
    onPress={() => router.push(route as any)}
    activeOpacity={0.75}
  >
    <View style={[styles.iconBox, { backgroundColor: color + "1A" }]}>
      <IconSymbol
        family={family as any}
        name={icon as any}
        size={22}
        color={color}
      />
    </View>
    <Text
      allowFontScaling={false}
      style={[styles.cardLabel, { color: theme.text.level1 }]}
      numberOfLines={2}
    >
      {label}
    </Text>
    <Text
      allowFontScaling={false}
      style={[styles.cardSub, { color: theme.text.level5 }]}
      numberOfLines={1}
    >
      {sub}
    </Text>
    <View style={[styles.cardAccent, { backgroundColor: color }]} />
  </TouchableOpacity>
);

// ─── Geniş widget kart (tam genişlik) ────────────────────────────────────────

const WideWidgetCard = ({
  label,
  sub,
  color,
  route,
  theme,
  children,
}: {
  label: string;
  sub: string;
  color: string;
  route: string;
  theme: any;
  children: React.ReactNode;
}) => (
  <TouchableOpacity
    style={[
      styles.wideCard,
      { backgroundColor: theme.ui.level2, borderColor: color + "28" },
    ]}
    onPress={() => router.push(route as any)}
    activeOpacity={0.8}
  >
    <View style={styles.wideCardContent}>{children}</View>
    <View style={styles.wideCardFooter}>
      <View>
        <Text
          allowFontScaling={false}
          style={[styles.widgetLabel, { color: theme.text.level1 }]}
        >
          {label}
        </Text>
        <Text
          allowFontScaling={false}
          style={[styles.widgetSub, { color: theme.text.level4 }]}
        >
          {sub}
        </Text>
      </View>
      <View
        style={[
          styles.goBtn,
          { backgroundColor: color + "18", borderColor: color + "40" },
        ]}
      >
        <IconSymbol
          family="Ionicons"
          name="arrow-forward"
          size={14}
          color={color}
        />
      </View>
    </View>
    <View style={[styles.cardAccent, { backgroundColor: color }]} />
  </TouchableOpacity>
);

// ─── Bölüm başlığı ────────────────────────────────────────────────────────────

const SectionHead = ({
  emoji,
  title,
  theme,
}: {
  emoji: string;
  title: string;
  theme: any;
}) => (
  <View style={styles.sectionHeader}>
    <Text style={styles.sectionEmoji}>{emoji}</Text>
    <Text
      allowFontScaling={false}
      style={[styles.sectionTitle, { color: theme.text.level2 }]}
    >
      {title}
    </Text>
    <View style={[styles.sectionLine, { backgroundColor: theme.ui.level3 }]} />
  </View>
);

// ─── Ana Bileşen ──────────────────────────────────────────────────────────────

const ToolsScreen = () => {
  const theme = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      <RamadanPattern opacity={0.3} />
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        <SafeAreaView style={{ flex: 1 }}>
          {/* Header */}
          <View style={styles.header}>
            <Text
              allowFontScaling={false}
              style={[styles.headerTitle, { color: theme.text.level1 }]}
            >
              Araçlar
            </Text>
            <Text
              allowFontScaling={false}
              style={[styles.headerSub, { color: theme.text.level4 }]}
            >
              Tüm İslami araçlar bir arada
            </Text>
          </View>

          {/* ── İBADET & DUA ──────────────────────────────── */}
          <SectionHead emoji="🤲" title="İbadet & Dua" theme={theme} />

          {/* Zikir — tam genişlik interaktif widget */}
          <View
            style={[
              styles.wideCard,
              styles.dhikrWidget,
              { backgroundColor: theme.ui.level2, borderColor: "#6366F128" },
            ]}
          >
            {/* Başlık bandı */}
            <View style={styles.dhikrWidgetHeader}>
              <View style={[styles.dhikrDot, { backgroundColor: "#6366F1" }]} />
              <Text
                allowFontScaling={false}
                style={[styles.widgetLabel, { color: theme.text.level1 }]}
              >
                Zikir
              </Text>
              <Text
                allowFontScaling={false}
                style={[
                  styles.widgetSub,
                  { color: theme.text.level4, marginLeft: 6 },
                ]}
              >
                Tesbih & Sayaç
              </Text>
            </View>
            {/* Sayaç — pointerEvents kaldırıldı, dokunulabilir */}
            <DhikrScreen />
            <View style={[styles.cardAccent, { backgroundColor: "#6366F1" }]} />
          </View>

          {/* ── BİLGİ & İLİM ──────────────────────────────── */}
          <SectionHead emoji="📚" title="Bilgi & İlim" theme={theme} />
          <View style={styles.grid}>
            <ToolCard
              label="Hz. Muhammed (s.a.v)"
              sub="Siyer ve Sünnetler"
              icon="newspaper"
              family="FontAwesome6"
              color="#10B981"
              route="../screens/Main/HzMuhammetLife/HzMuhammetLife"
              theme={theme}
            />
            <ToolCard
              label="Kur'an Rehberi"
              sub="Konulu Ayetler"
              icon="scale-balanced"
              family="FontAwesome6"
              color="#EF4444"
              route="../screens/Main/QuranGuide/QuranGuide"
              theme={theme}
            />
            <ToolCard
              label="İslami Bilgiler"
              sub="Namaz, Abdest..."
              icon="graduation-cap"
              family="FontAwesome6"
              color="#6366F1"
              route="../screens/Main/IslamicInformation/IslamicInformation"
              theme={theme}
            />
            <ToolCard
              label="Huzur Veren Ayetler"
              sub="Allah'a Güven"
              icon="heart"
              family="Feather"
              color="#F59E0B"
              route="../screens/Main/FloatingCard/FloatingCard"
              theme={theme}
            />
          </View>

          {/* ── HESAP & KONUM ─────────────────────────────── */}
          <SectionHead emoji="🧭" title="Hesap & Konum" theme={theme} />
          <View style={styles.grid}>
            <ToolCard
              label="Zekat & Fitre"
              sub="Hesaplayıcı"
              icon="calculator"
              family="AntDesign"
              color="#F59E0B"
              route="../screens/Main/ZekatFitreScreen/ZekatFitreScreen"
              theme={theme}
            />
            <ToolCard
              label="Camiler"
              sub="En Yakın Camiler"
              icon="mosque"
              family="FontAwesome5"
              color="#22C55E"
              route="../screens/Main/MosqueFinder/MosqueFinder"
              theme={theme}
            />
          </View>
        </SafeAreaView>
      </ScrollView>
    </View>
  );
};

export default ToolsScreen;

// ─── Stiller ─────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 16,
  },
  headerTitle: { fontSize: 32, fontWeight: "800", letterSpacing: -0.5 },
  headerSub: { fontSize: 13, marginTop: 2 },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: H_PAD,
    marginBottom: 10,
    marginTop: 4,
    gap: 6,
  },
  sectionEmoji: { fontSize: 16 },
  sectionTitle: { fontSize: 13, fontWeight: "700", letterSpacing: 0.3 },
  sectionLine: { flex: 1, height: 1, marginLeft: 4 },

  // Grid
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: H_PAD,
    gap: COL_GAP,
    marginBottom: 12,
  },

  // Standart kart
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    paddingBottom: 18,
    gap: 6,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 3,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  cardLabel: { fontSize: 13, fontWeight: "700", lineHeight: 17 },
  cardSub: { fontSize: 11 },
  cardAccent: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    opacity: 0.5,
  },

  // Geniş widget kart
  wideCard: {
    marginHorizontal: H_PAD,
    marginBottom: 10,
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 3,
  },
  wideCardContent: {
    alignItems: "center",
    paddingTop: 8,
    paddingBottom: 4,
  },
  wideCardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.06)",
  },
  widgetLabel: { fontSize: 14, fontWeight: "700" },
  widgetSub: { fontSize: 11, marginTop: 1 },
  goBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  // Zikir interaktif widget
  dhikrWidget: {
    paddingBottom: 12,
  },
  dhikrWidgetHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)",
  },
  dhikrDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  // Kıble widget preview
  qiblaPreview: {
    height: 120,
    justifyContent: "center",
    alignItems: "center",
  },
});
