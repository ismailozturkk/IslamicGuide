import { useTheme } from "@/hooks/useTheme";
import React, { useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import elifbaData from "../../../../json/elifba_data.json";
import practiceData from "../../../../json/practice_data.json";

/* ─── Interfaces ────────────────────────────────────────────────── */

interface LetterForm {
  isolated: string;
  initial: string;
  medial: string;
  final: string;
}

interface LetterVowels {
  fetha?: string;
  kesra?: string;
  damme?: string;
  tenvin_fetha?: string;
  tenvin_kesra?: string;
  tenvin_damme?: string;
}

interface LetterRules {
  shedde?: string;
  cezm?: string;
}

interface Letter {
  id: number;
  name: string;
  type: string;
  forms: LetterForm;
  vowels: LetterVowels;
  rules?: LetterRules;
  audio?: string;
}

interface PracticeExample {
  id: string;
  word: string;
  transliteration: string;
  audio?: string;
  tags: string[];
}

/* ─── Constants ─────────────────────────────────────────────────── */

const VOWEL_LABELS: Record<string, string> = {
  fetha: "Fetha (Üstün)",
  kesra: "Kesra (Esre)",
  damme: "Damme (Ötre)",
  tenvin_fetha: "Tenvin Fetha",
  tenvin_kesra: "Tenvin Kesra",
  tenvin_damme: "Tenvin Damme",
};

const TAG_LABELS: Record<string, string> = {
  fetha: "Fetha",
  kesra: "Kesra",
  damme: "Damme",
  tenvin_fetha: "Tenvin Fetha",
  tenvin_kesra: "Tenvin Kesra",
  tenvin_damme: "Tenvin Damme",
  shedde: "Şedde",
  cezm: "Cezm",
  med: "Med",
  kalin: "Kalın",
};

const VOWEL_KEYS = [
  "fetha",
  "kesra",
  "damme",
  "tenvin_fetha",
  "tenvin_kesra",
  "tenvin_damme",
] as const;

type VowelKey = (typeof VOWEL_KEYS)[number];

/* ─── Helpers ───────────────────────────────────────────────────── */

const getTypeColor = (type: string, theme: any): string => {
  if (type.includes("peltek")) return theme.brand.green;
  if (type.includes("kalin")) return theme.brand.red;
  if (type.includes("ince")) return theme.brand.cyan;
  return theme.brand.gold;
};

const getTypeLabel = (type: string): string => {
  const map: Record<string, string> = {
    ince: "İnce",
    kalin: "Kalın",
    ince_peltek: "İnce Peltek",
    kalin_peltek: "Kalın Peltek",
    ince_keskin: "İnce Keskin",
    kalin_bogaz: "Boğaz",
    ozel: "Özel",
  };
  return map[type] ?? type;
};

const letters: Letter[] = elifbaData.alphabet as Letter[];
const practices: PracticeExample[] =
  practiceData.practice_examples as PracticeExample[];

/* ─── Component ─────────────────────────────────────────────────── */

type Tab = "alphabet" | "practice";

const ElifBa = () => {
  const theme = useTheme();
  const styles = getStyles(theme);

  const [activeTab, setActiveTab] = useState<Tab>("alphabet");
  const [selected, setSelected] = useState<Letter | null>(null);
  const [activeVowel, setActiveVowel] = useState<VowelKey>("fetha");
  const [practiceFilter, setPracticeFilter] = useState<string | null>(null);

  const openModal = (letter: Letter) => {
    setSelected(letter);
    const first = VOWEL_KEYS.find((k) => !!letter.vowels[k]);
    setActiveVowel(first ?? "fetha");
  };

  const closeModal = () => setSelected(null);

  // Available vowel keys for the selected letter
  const vowelKeys = selected
    ? VOWEL_KEYS.filter((k) => !!selected.vowels[k])
    : [];

  // Unique tags across all practice items
  const allTags = Array.from(new Set(practices.flatMap((p) => p.tags))).sort();

  const filteredPractices = practiceFilter
    ? practices.filter((p) => p.tags.includes(practiceFilter))
    : practices;

  /* ── Render: Letter card ── */
  const renderLetter = ({ item }: { item: Letter }) => {
    const typeColor = getTypeColor(item.type, theme);
    return (
      <TouchableOpacity
        style={[styles.card, { borderColor: typeColor + "55" }]}
        onPress={() => openModal(item)}
        activeOpacity={0.75}
      >
        <View style={[styles.cardBar, { backgroundColor: typeColor }]} />
        <Text style={[styles.arabicChar, { color: typeColor }]}>
          {item.forms.isolated}
        </Text>
        <Text style={styles.letterName}>{item.name}</Text>
        <View style={[styles.typeBadge, { backgroundColor: typeColor + "22" }]}>
          <Text style={[styles.typeLabel, { color: typeColor }]}>
            {getTypeLabel(item.type)}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  /* ── Render: Practice card ── */
  const renderPractice = ({ item }: { item: PracticeExample }) => (
    <View style={styles.practiceCard}>
      <Text style={styles.practiceWord}>{item.word}</Text>
      <Text style={styles.practiceTranslit}>{item.transliteration}</Text>
      <View style={styles.tagsRow}>
        {item.tags.map((tag) => (
          <View
            key={tag}
            style={[styles.tagChip, { backgroundColor: theme.accent + "22" }]}
          >
            <Text style={[styles.tagText, { color: theme.accent }]}>
              {TAG_LABELS[tag] ?? tag}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <Text style={styles.title}>Elif-Ba</Text>
        <Text style={styles.subtitle}>
          Arap Alfabesi • {letters.length} Harf
        </Text>

        {/* Legend */}
        <View style={styles.legend}>
          {[
            { label: "Kalın", color: theme.brand.red },
            { label: "İnce", color: theme.brand.cyan },
            { label: "Peltek", color: theme.brand.green },
            { label: "Diğer", color: theme.brand.gold },
          ].map((item) => (
            <View key={item.label} style={styles.legendItem}>
              <View
                style={[styles.legendDot, { backgroundColor: item.color }]}
              />
              <Text style={styles.legendText}>{item.label}</Text>
            </View>
          ))}
        </View>

        {/* Tab bar */}
        <View style={styles.tabBar}>
          {(["alphabet", "practice"] as Tab[]).map((t) => (
            <TouchableOpacity
              key={t}
              style={[
                styles.tabBarBtn,
                activeTab === t && {
                  backgroundColor: theme.accent,
                },
              ]}
              onPress={() => setActiveTab(t)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.tabBarText,
                  { color: activeTab === t ? "#fff" : theme.text.level3 },
                ]}
              >
                {t === "alphabet" ? "Alfabe" : "Alıştırma"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* ── Alphabet Grid ── */}
      {activeTab === "alphabet" && (
        <FlatList
          data={letters}
          keyExtractor={(item) => item.id.toString()}
          numColumns={4}
          contentContainerStyle={styles.grid}
          renderItem={renderLetter}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* ── Practice Tab ── */}
      {activeTab === "practice" && (
        <View style={{ flex: 1 }}>
          {/* Tag filter */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0, flexShrink: 0 }}
            contentContainerStyle={styles.filterRow}
          >
            <TouchableOpacity
              style={[
                styles.filterChip,
                !practiceFilter && {
                  backgroundColor: theme.accent,
                  borderColor: theme.accent,
                },
              ]}
              onPress={() => setPracticeFilter(null)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  { color: !practiceFilter ? "#fff" : theme.text.level3 },
                ]}
              >
                Tümü
              </Text>
            </TouchableOpacity>
            {allTags.map((tag) => (
              <TouchableOpacity
                key={tag}
                style={[
                  styles.filterChip,
                  practiceFilter === tag && {
                    backgroundColor: theme.accent,
                    borderColor: theme.accent,
                  },
                ]}
                onPress={() =>
                  setPracticeFilter(practiceFilter === tag ? null : tag)
                }
              >
                <Text
                  style={[
                    styles.filterChipText,
                    {
                      color:
                        practiceFilter === tag ? "#fff" : theme.text.level3,
                    },
                  ]}
                >
                  {TAG_LABELS[tag] ?? tag}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <FlatList
            data={filteredPractices}
            keyExtractor={(item) => item.id}
            numColumns={2}
            contentContainerStyle={styles.practiceGrid}
            renderItem={renderPractice}
            showsVerticalScrollIndicator={false}
          />
        </View>
      )}

      {/* ── Detail Modal ── */}
      <Modal
        visible={!!selected}
        transparent
        animationType="slide"
        onRequestClose={closeModal}
        statusBarTranslucent
      >
        {/* Dış arka plan — kapatır */}
        <Pressable style={styles.overlay} onPress={closeModal}>
          {/* İçeri basınca kapanmasın, ama scroll çalışsın */}
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            {selected && (
              <>
                {/* Handle */}
                <View style={styles.handle} />

                {/* ScrollView sheet içinde sınırlı — nestedScrollEnabled ile */}
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                  nestedScrollEnabled
                  keyboardShouldPersistTaps="handled"
                >
                  {/* Letter header */}
                  <View style={styles.modalHeader}>
                    <Text
                      style={[
                        styles.modalArabic,
                        { color: getTypeColor(selected.type, theme) },
                      ]}
                    >
                      {selected.forms.isolated}
                    </Text>
                    <Text style={styles.modalName}>{selected.name}</Text>
                    <View
                      style={[
                        styles.typeBadge,
                        {
                          backgroundColor:
                            getTypeColor(selected.type, theme) + "22",
                          alignSelf: "center",
                          marginTop: 4,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.typeLabel,
                          { color: getTypeColor(selected.type, theme) },
                        ]}
                      >
                        {getTypeLabel(selected.type)}
                      </Text>
                    </View>
                  </View>

                  {/* Forms Section */}
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Yazılış Şekilleri</Text>
                    <View style={styles.formsRow}>
                      {(
                        [
                          { key: "isolated", label: "Müstakil" },
                          { key: "initial", label: "Baş" },
                          { key: "medial", label: "Orta" },
                          { key: "final", label: "Son" },
                        ] as const
                      ).map(({ key, label }) => (
                        <View key={key} style={styles.formCard}>
                          <Text
                            style={[
                              styles.formChar,
                              { color: getTypeColor(selected.type, theme) },
                            ]}
                          >
                            {selected.forms[key]}
                          </Text>
                          <Text style={styles.formLabel}>{label}</Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  {/* Vowels Section */}
                  {vowelKeys.length > 0 && (
                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>Harekeler</Text>

                      {/* Vowel Tabs */}
                      <View style={styles.tabs}>
                        {vowelKeys.map((k) => {
                          const isActive = activeVowel === k;
                          return (
                            <TouchableOpacity
                              key={k}
                              style={[
                                styles.tab,
                                isActive && {
                                  backgroundColor: theme.accent + "22",
                                  borderColor: theme.accent,
                                },
                              ]}
                              onPress={() => setActiveVowel(k)}
                            >
                              <Text
                                style={[
                                  styles.tabText,
                                  {
                                    color: isActive
                                      ? theme.accent
                                      : theme.text.level3,
                                  },
                                ]}
                              >
                                {VOWEL_LABELS[k]}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      {/* Vowel Display */}
                      {selected.vowels[activeVowel] && (
                        <View style={styles.vowelCard}>
                          <Text
                            style={[
                              styles.vowelChar,
                              { color: theme.brand.gold },
                            ]}
                          >
                            {selected.vowels[activeVowel]}
                          </Text>
                          <View style={styles.vowelSoundBadge}>
                            <Text style={styles.vowelSoundText}>
                              {VOWEL_LABELS[activeVowel]}
                            </Text>
                          </View>
                        </View>
                      )}
                    </View>
                  )}

                  {/* Rules Section (Şedde & Cezm) */}
                  {selected.rules &&
                    (selected.rules.shedde || selected.rules.cezm) && (
                      <View style={styles.section}>
                        <Text style={styles.sectionTitle}>
                          Kurallar (Şedde & Cezm)
                        </Text>
                        <View style={styles.rulesRow}>
                          {selected.rules.shedde && (
                            <View style={styles.ruleCard}>
                              <Text
                                style={[
                                  styles.ruleChar,
                                  { color: theme.brand.green },
                                ]}
                              >
                                {selected.rules.shedde}
                              </Text>
                              <Text style={styles.ruleLabel}>Şedde</Text>
                            </View>
                          )}
                          {selected.rules.cezm && (
                            <View style={styles.ruleCard}>
                              <Text
                                style={[
                                  styles.ruleChar,
                                  { color: theme.brand.red },
                                ]}
                              >
                                {selected.rules.cezm}
                              </Text>
                              <Text style={styles.ruleLabel}>Cezm</Text>
                            </View>
                          )}
                        </View>
                      </View>
                    )}
                </ScrollView>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

export default ElifBa;

/* ─── Styles ────────────────────────────────────────────────────── */

const getStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.ui.level1,
    },

    /* Header */
    header: {
      paddingTop: 56,
      paddingBottom: 12,
      paddingHorizontal: 20,
      backgroundColor: theme.ui.level2,
      borderBottomWidth: 1,
      borderBottomColor: theme.ui.level3,
    },
    title: {
      fontSize: 28,
      fontWeight: "800",
      color: theme.text.level1,
      letterSpacing: 0.5,
    },
    subtitle: {
      fontSize: 13,
      color: theme.text.level3,
      marginTop: 2,
      marginBottom: 12,
    },
    legend: {
      flexDirection: "row",
      gap: 14,
      marginBottom: 14,
    },
    legendItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
    },
    legendDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    legendText: {
      fontSize: 11,
      color: theme.text.level3,
    },

    /* Tab bar */
    tabBar: {
      flexDirection: "row",
      backgroundColor: theme.ui.level3,
      borderRadius: 12,
      padding: 3,
      gap: 3,
    },
    tabBarBtn: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 10,
      alignItems: "center",
    },
    tabBarText: {
      fontSize: 13,
      fontWeight: "700",
    },

    /* Alphabet Grid */
    grid: {
      padding: 12,
      paddingBottom: 100,
    },
    card: {
      flex: 1,
      margin: 5,
      borderRadius: 14,
      backgroundColor: theme.ui.level2,
      borderWidth: 1,
      alignItems: "center",
      paddingVertical: 14,
      paddingHorizontal: 6,
      overflow: "hidden",
      position: "relative",
    },
    cardBar: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 3,
      borderTopLeftRadius: 14,
      borderTopRightRadius: 14,
    },
    arabicChar: {
      fontSize: 32,
      fontWeight: "700",
      marginTop: 4,
      includeFontPadding: false,
    },
    letterName: {
      fontSize: 11,
      color: theme.text.level2,
      fontWeight: "600",
      marginTop: 4,
    },
    typeBadge: {
      borderRadius: 6,
      paddingHorizontal: 6,
      paddingVertical: 2,
      marginTop: 5,
    },
    typeLabel: {
      fontSize: 9,
      fontWeight: "700",
    },

    /* Practice */
    filterRow: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      gap: 8,
      flexDirection: "row",
      alignItems: "center",
    },
    filterChip: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.ui.level4,
      backgroundColor: theme.ui.level2,
      alignSelf: "center", // ← ekstra güvence
    },
    filterChipText: {
      fontSize: 12,
      fontWeight: "600",
    },
    practiceGrid: {
      paddingHorizontal: 12,
      paddingBottom: 100,
    },
    practiceCard: {
      flex: 1,
      margin: 5,
      backgroundColor: theme.ui.level2,
      borderRadius: 16,
      padding: 14,
      alignItems: "center",
      borderWidth: 1,
      borderColor: theme.ui.level3,
    },
    practiceWord: {
      fontSize: 36,
      fontWeight: "700",
      color: theme.text.level1,
      includeFontPadding: false,
      marginBottom: 6,
      textAlign: "center",
    },
    practiceTranslit: {
      fontSize: 13,
      color: theme.text.level2,
      fontWeight: "600",
      marginBottom: 10,
    },
    tagsRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 4,
      justifyContent: "center",
    },
    tagChip: {
      borderRadius: 8,
      paddingHorizontal: 7,
      paddingVertical: 2,
    },
    tagText: {
      fontSize: 9,
      fontWeight: "700",
    },

    /* Modal */
    overlay: {
      flex: 1,
      backgroundColor: "#00000080",
      justifyContent: "flex-end",
    },
    sheet: {
      backgroundColor: theme.ui.level2,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingHorizontal: 20,
      paddingBottom: 40,
      maxHeight: "85%",
    },
    handle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.ui.level4,
      alignSelf: "center",
      marginTop: 12,
      marginBottom: 20,
    },

    /* Modal Header */
    modalHeader: {
      alignItems: "center",
      marginBottom: 16,
    },
    modalArabic: {
      fontSize: 52, // 72 → 52 (daha minimalist)
      fontWeight: "700",
      includeFontPadding: false,
    },
    modalName: {
      fontSize: 18, // 22 → 18
      fontWeight: "700",
      color: theme.text.level1,
      marginTop: 2,
    },

    /* Section */
    section: {
      marginBottom: 16, // 24 → 16
    },
    sectionTitle: {
      fontSize: 11, // 13 → 11
      fontWeight: "700",
      color: theme.text.level4,
      textTransform: "uppercase",
      letterSpacing: 0.8,
      marginBottom: 8, // 12 → 8
    },

    /* Forms Row */
    formsRow: {
      flexDirection: "row",
      gap: 6,
    },
    formCard: {
      flex: 1,
      backgroundColor: theme.ui.level3,
      borderRadius: 10,
      alignItems: "center",
      paddingVertical: 10, // 14 → 10
      borderWidth: 1,
      borderColor: theme.ui.level4,
    },
    formChar: {
      fontSize: 22, // 26 → 22
      fontWeight: "700",
      includeFontPadding: false,
    },
    formLabel: {
      fontSize: 9,
      color: theme.text.level4,
      marginTop: 4,
      fontWeight: "600",
    },

    /* Vowels */
    tabs: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 16,
      flexWrap: "wrap",
    },
    tab: {
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.ui.level4,
    },
    tabText: {
      fontSize: 12,
      fontWeight: "600",
    },
    vowelCard: {
      backgroundColor: theme.ui.level3,
      borderRadius: 14,
      alignItems: "center",
      paddingVertical: 16, // 24 → 16
      borderWidth: 1,
      borderColor: theme.ui.level4,
    },
    vowelChar: {
      fontSize: 52, // 64 → 52
      fontWeight: "700",
      includeFontPadding: false,
    },
    vowelSoundBadge: {
      marginTop: 12,
      backgroundColor: theme.brand.gold + "22",
      borderRadius: 20,
      paddingHorizontal: 20,
      paddingVertical: 6,
    },
    vowelSoundText: {
      color: theme.brand.gold,
      fontSize: 14,
      fontWeight: "700",
    },

    /* Rules (Şedde & Cezm) */
    rulesRow: {
      flexDirection: "row",
      gap: 12,
    },
    ruleCard: {
      flex: 1,
      backgroundColor: theme.ui.level3,
      borderRadius: 14,
      alignItems: "center",
      paddingVertical: 18,
      borderWidth: 1,
      borderColor: theme.ui.level4,
    },
    ruleChar: {
      fontSize: 42,
      fontWeight: "700",
      includeFontPadding: false,
    },
    ruleLabel: {
      fontSize: 11,
      color: theme.text.level3,
      marginTop: 8,
      fontWeight: "700",
    },
  });
