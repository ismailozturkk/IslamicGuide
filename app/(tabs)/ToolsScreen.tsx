import IconSymbol from "@/components/IconSymbol";
import TabScrollMarker from "@/components/navigation/TabScrollMarker";
import RamadanPattern from "@/components/RamadanPattern";
import { useTabBarScrollSync } from "@/hooks/useTabBarScrollSync";
import { useTheme } from "@/hooks/useTheme";
import { router } from "expo-router";
import React from "react";
import {
  Dimensions,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import DhikrScreen from "../screens/DhikrScreen";
import TesbihScreen, { TESBIHS, TESBIH_COLORS } from "../screens/TesbihScreen";
import { useSettings } from "../../context/SettingsContext";

const { width } = Dimensions.get("window");
const COL_GAP = 8;
const H_PAD = 14;
const CARD_W = Math.floor((width - H_PAD * 2 - COL_GAP * 2) / 3);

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
        flexBasis: CARD_W,
      },
    ]}
    onPress={() => router.push(route as any)}
    activeOpacity={0.75}
  >
    <View style={[styles.cardGlow, { backgroundColor: color + "12" }]} />
    <View style={styles.cardTopRow}>
      <View style={[styles.iconBox, { backgroundColor: color + "18" }]}>
        <IconSymbol
          family={family as any}
          name={icon as any}
          size={21}
          color={color}
        />
      </View>
      <View
        style={[
          styles.cardGo,
          {
            backgroundColor: theme.ui.level3,
            borderColor: color + "24",
          },
        ]}
      >
        <IconSymbol
          family="Ionicons"
          name="chevron-forward"
          size={12}
          color={color}
        />
      </View>
    </View>
    <Text
      allowFontScaling={false}
      style={[styles.cardLabel, { color: theme.text.level1 }]}
      numberOfLines={2}
    >
      {label}
    </Text>
    <View
      style={[
        styles.cardSubPill,
        {
          backgroundColor: theme.ui.level3,
          borderColor: theme.ui.level4,
        },
      ]}
    >
      <Text
        allowFontScaling={false}
        style={[styles.cardSub, { color: theme.text.level4 }]}
        numberOfLines={1}
      >
        {sub}
      </Text>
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
  const { onScroll, contentBottom } = useTabBarScrollSync();
  const { settingsState, updateSetting } = useSettings();
  const isTesbihMode = settingsState.dhikrMode === "tesbih";
  const selectedTesbih = TESBIHS[settingsState.tesbihSelectedId] || TESBIHS[0];
  const activeColor =
    TESBIH_COLORS[settingsState.tesbihSelectedId] ||
    (isTesbihMode ? "#10B981" : "#6366F1");


  return (
    <View style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      <RamadanPattern opacity={0.3} />
      <TabScrollMarker>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingBottom: Math.max(110, contentBottom) }}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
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

          {/* Zikir & Tesbih — birleşik widget */}
          <View
            style={[
              styles.wideCard,
              styles.dhikrWidget,
              {
                backgroundColor: theme.ui.level2,
                borderColor: activeColor + "28",
              },
            ]}
          >
            {/* Başlık bandı */}
            <View style={styles.dhikrWidgetHeader}>
              <View
                style={[
                  styles.dhikrIconBox,
                  {
                    backgroundColor: activeColor + "18",
                  },
                ]}
              >
                <IconSymbol
                  family={isTesbihMode ? "MaterialCommunityIcons" : "FontAwesome5"}
                  name={isTesbihMode ? "counter" : "praying-hands"}
                  size={14}
                  color={activeColor}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  allowFontScaling={false}
                  style={[styles.widgetLabel, { color: theme.text.level1 }]}
                >
                  Zikir
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.widgetSub, { color: theme.text.level4 }]}
                >
                  {selectedTesbih.name}
                </Text>
              </View>
              <View
                style={[
                  styles.dhikrStatusPill,
                  {
                    backgroundColor: activeColor + "14",
                    borderColor: activeColor + "30",
                  },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.dhikrStatusText,
                    { color: activeColor },
                  ]}
                >
                  {isTesbihMode ? "→ Çek" : "Canlı sayaç"}
                </Text>
              </View>
            </View>

            <View style={styles.dhikrControls}>
              <View
                style={[
                  styles.modeSwitch,
                  {
                    backgroundColor: theme.ui.level3,
                    borderColor: theme.ui.level4,
                  },
                ]}
              >
                {[
                  {
                    key: "tap" as const,
                    label: "Basma",
                    icon: "gesture-tap",
                  },
                  {
                    key: "tesbih" as const,
                    label: "Tesbih",
                    icon: "counter",
                  },
                ].map((item) => {
                  const selected = settingsState.dhikrMode === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      activeOpacity={0.75}
                      onPress={() => updateSetting("dhikrMode", item.key)}
                      style={[
                        styles.modeOption,
                        selected && { backgroundColor: activeColor + "18" },
                      ]}
                    >
                      <IconSymbol
                        family="MaterialCommunityIcons"
                        name={item.icon}
                        size={15}
                        color={selected ? activeColor : theme.text.level4}
                      />
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.modeText,
                          {
                            color: selected ? activeColor : theme.text.level4,
                            fontWeight: selected ? "800" : "600",
                          },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={TESBIHS}
                keyExtractor={(item) => item.id.toString()}
                contentContainerStyle={styles.tesbihTypeList}
                renderItem={({ item }) => {
                  const color = TESBIH_COLORS[item.id] || activeColor;
                  const selected = settingsState.tesbihSelectedId === item.id;
                  return (
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => updateSetting("tesbihSelectedId", item.id)}
                      style={[
                        styles.tesbihTypeChip,
                        {
                          backgroundColor: selected
                            ? color + "22"
                            : theme.ui.level3,
                          borderColor: selected ? color : theme.ui.level4,
                        },
                      ]}
                    >
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.tesbihTypeText,
                          {
                            color: selected ? color : theme.text.level4,
                            fontWeight: selected ? "800" : "600",
                          },
                        ]}
                      >
                        {item.name}
                      </Text>
                    </TouchableOpacity>
                  );
                }}
              />
            </View>

            {/* Moda göre içerik */}
            {isTesbihMode ? (
              <TesbihScreen compact />
            ) : (
              <DhikrScreen compact />
            )}
            <View
              style={[
                styles.cardAccent,
                { backgroundColor: activeColor },
              ]}
            />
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
            <ToolCard
              label="Esma-ül Hüsna"
              sub="99 güzel isim"
              icon="star"
              family="FontAwesome"
              color="#06B6D4"
              route="../screens/EsmaUlHusna"
              theme={theme}
            />
            <ToolCard
              label="Hac ve Umre"
              sub="Menasik Rehberi"
              icon="kaaba"
              family="FontAwesome6"
              color="#D4A017"
              route="../screens/Main/HajjUmrahGuide/HajjUmrahGuide"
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

          {/* ── SIKÇA SORULAN SORULAR ─────────────────────── */}
          <SectionHead emoji="❓" title="Sıkça Sorulan Sorular" theme={theme} />
          <View style={styles.grid}>
            <ToolCard
              label="İslami SSS"
              sub="12+ kategori · 300+ soru"
              icon="help-circle"
              family="Ionicons"
              color="#8B5CF6"
              route="../screens/Main/FAQ/FAQScreen"
              theme={theme}
            />
          </View>
        </SafeAreaView>
      </ScrollView>
      </TabScrollMarker>
    </View>
  );
};

export default ToolsScreen;

// ─── Stiller ─────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 12,
  },
  headerTitle: { fontSize: 30, fontWeight: "800", letterSpacing: -0.5 },
  headerSub: { fontSize: 13, marginTop: 2 },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: H_PAD,
    marginBottom: 8,
    marginTop: 2,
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
    columnGap: COL_GAP,
    rowGap: COL_GAP,
    marginBottom: 12,
  },

  // Standart kart
  card: {
    minHeight: 116,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 9,
    gap: 7,
    alignItems: "stretch",
    justifyContent: "space-between",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  cardGlow: {
    position: "absolute",
    width: 64,
    height: 64,
    borderRadius: 32,
    right: -20,
    top: -22,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  cardGo: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  cardLabel: {
    fontSize: 11.5,
    fontWeight: "900",
    lineHeight: 15,
    textAlign: "left",
    minHeight: 30,
  },
  cardSubPill: {
    alignSelf: "flex-start",
    maxWidth: "100%",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  cardSub: {
    fontSize: 9.5,
    fontWeight: "700",
    textAlign: "left",
  },
  cardAccent: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    width: 3,
    opacity: 0.65,
  },

  // Geniş widget kart
  wideCard: {
    marginHorizontal: H_PAD,
    marginBottom: 12,
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 3,
  },
  widgetLabel: { fontSize: 14, fontWeight: "700" },
  widgetSub: { fontSize: 11, marginTop: 1 },

  // Zikir interaktif widget
  dhikrWidget: {
    paddingBottom: 8,
  },
  dhikrWidgetHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingTop: 11,
    paddingBottom: 8,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)",
  },
  dhikrIconBox: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  dhikrStatusPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  dhikrStatusText: {
    color: "#6366F1",
    fontSize: 10,
    fontWeight: "900",
  },
  dhikrControls: {
    paddingHorizontal: 12,
    paddingTop: 10,
    gap: 9,
  },
  modeSwitch: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: 14,
    padding: 3,
    gap: 4,
  },
  modeOption: {
    flex: 1,
    minHeight: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 5,
  },
  modeText: {
    fontSize: 11,
  },
  tesbihTypeList: {
    gap: 7,
    paddingRight: 4,
  },
  tesbihTypeChip: {
    borderWidth: 1.5,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  tesbihTypeText: {
    fontSize: 10.5,
  },
});
