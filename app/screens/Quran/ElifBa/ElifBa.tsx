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

interface LetterForm {
  isolated: string;
  initial: string;
  medial: string;
  final: string;
}

interface VowelEntry {
  char: string;
  sound: string;
  audio?: string;
}

interface LetterVowels {
  fetha?: VowelEntry;
  kesra?: VowelEntry;
  damma?: VowelEntry;
}

interface Letter {
  id: number;
  name: string;
  type: string;
  forms: LetterForm;
  vowels: LetterVowels;
  audio?: string;
}

const VOWEL_LABELS: Record<string, string> = {
  fetha: "Üstün (Fetha)",
  kesra: "Esre (Kesra)",
  damma: "Ötre (Damme)",
};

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

const ElifBa = () => {
  const theme = useTheme();
  const styles = getStyles(theme);

  const [selected, setSelected] = useState<Letter | null>(null);
  const [activeVowel, setActiveVowel] = useState<"fetha" | "kesra" | "damma">("fetha");

  const openModal = (letter: Letter) => {
    setSelected(letter);
    // Default to first available vowel
    const first = (["fetha", "kesra", "damma"] as const).find(
      (k) => !!letter.vowels[k]
    );
    setActiveVowel(first ?? "fetha");
  };

  const closeModal = () => setSelected(null);

  const renderLetter = ({ item }: { item: Letter }) => {
    const typeColor = getTypeColor(item.type, theme);
    return (
      <TouchableOpacity
        style={[styles.card, { borderColor: typeColor + "55" }]}
        onPress={() => openModal(item)}
        activeOpacity={0.75}
      >
        {/* Color bar */}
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

  const vowelKeys = selected
    ? (["fetha", "kesra", "damma"] as const).filter((k) => !!selected.vowels[k])
    : [];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Elif-Ba</Text>
        <Text style={styles.subtitle}>Arap Alfabesi • {letters.length} Harf</Text>

        {/* Legend */}
        <View style={styles.legend}>
          {[
            { label: "Kalın", color: theme.brand.red },
            { label: "İnce", color: theme.brand.cyan },
            { label: "Peltek", color: theme.brand.green },
            { label: "Diğer", color: theme.brand.gold },
          ].map((item) => (
            <View key={item.label} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: item.color }]} />
              <Text style={styles.legendText}>{item.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Grid */}
      <FlatList
        data={letters}
        keyExtractor={(item) => item.id.toString()}
        numColumns={4}
        contentContainerStyle={styles.grid}
        renderItem={renderLetter}
        showsVerticalScrollIndicator={false}
      />

      {/* Detail Modal */}
      <Modal
        visible={!!selected}
        transparent
        animationType="slide"
        onRequestClose={closeModal}
      >
        <Pressable style={styles.overlay} onPress={closeModal}>
          <Pressable
            style={styles.sheet}
            onPress={(e) => e.stopPropagation()}
          >
            {selected && (
              <ScrollView showsVerticalScrollIndicator={false}>
                {/* Handle */}
                <View style={styles.handle} />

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
                  <Text style={styles.sectionTitle}>Harfin Yazılış Şekilleri</Text>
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

                    {/* Tabs */}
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
                                { color: isActive ? theme.accent : theme.text.level3 },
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
                          {selected.vowels[activeVowel]!.char}
                        </Text>
                        <View style={styles.vowelSoundBadge}>
                          <Text style={styles.vowelSoundText}>
                            Ses: {selected.vowels[activeVowel]!.sound}
                          </Text>
                        </View>
                      </View>
                    )}
                  </View>
                )}
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

export default ElifBa;

const getStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.ui.level1,
    },

    /* Header */
    header: {
      paddingTop: 56,
      paddingBottom: 16,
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

    /* Grid */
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
      marginBottom: 24,
    },
    modalArabic: {
      fontSize: 72,
      fontWeight: "700",
      includeFontPadding: false,
    },
    modalName: {
      fontSize: 22,
      fontWeight: "800",
      color: theme.text.level1,
      marginTop: 4,
    },

    /* Section */
    section: {
      marginBottom: 24,
    },
    sectionTitle: {
      fontSize: 13,
      fontWeight: "700",
      color: theme.text.level3,
      textTransform: "uppercase",
      letterSpacing: 0.8,
      marginBottom: 12,
    },

    /* Forms Row */
    formsRow: {
      flexDirection: "row",
      gap: 8,
    },
    formCard: {
      flex: 1,
      backgroundColor: theme.ui.level3,
      borderRadius: 12,
      alignItems: "center",
      paddingVertical: 14,
      borderWidth: 1,
      borderColor: theme.ui.level4,
    },
    formChar: {
      fontSize: 26,
      fontWeight: "700",
      includeFontPadding: false,
    },
    formLabel: {
      fontSize: 10,
      color: theme.text.level3,
      marginTop: 6,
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
      borderRadius: 16,
      alignItems: "center",
      paddingVertical: 24,
      borderWidth: 1,
      borderColor: theme.ui.level4,
    },
    vowelChar: {
      fontSize: 64,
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
  });
