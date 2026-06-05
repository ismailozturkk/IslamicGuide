// components/ai-cards/DuaCollectionCard.tsx
// Dua koleksiyonu kartı — Arapça + transliterasyon + anlam + kaynak

import { useTheme } from "@/hooks/useTheme";
import { AIDuaCollection } from "@/lib/aiTypes";
import { Ionicons } from "@expo/vector-icons";
import { parseQuranReference } from "@/lib/aiHelpers";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function DuaCollectionCard({
  data,
}: {
  data: AIDuaCollection;
}) {
  const theme = useTheme();
  const [expandedIdx, setExpandedIdx] = useState<number | null>(0);

  return (
    <View style={[s.card, { backgroundColor: theme.ui.level2 }]}>
      {/* ── Hero Header ───────────────────────────────────────── */}
      <LinearGradient
        colors={["#00C9A7", "#4FC3F7"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={s.hero}
      >
        <Ionicons name="moon" size={28} color="#fff" />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text allowFontScaling={false} style={s.heroTitle}>
            {data.title}
          </Text>
          <Text allowFontScaling={false} style={s.heroSummary}>
            {data.summary}
          </Text>
        </View>
      </LinearGradient>

      {/* ── Dua Sayısı Badge ──────────────────────────────────── */}
      <View style={s.countRow}>
        <View
          style={[
            s.countBadge,
            { backgroundColor: `${theme.accent}18` },
          ]}
        >
          <Ionicons name="layers" size={14} color={theme.accent} />
          <Text
            allowFontScaling={false}
            style={[s.countText, { color: theme.accent }]}
          >
            {(data.duas || []).length} Dua
          </Text>
        </View>
      </View>

      {/* ── Dua Kartları (Yatay Scroll) ───────────────────────── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.duaScroll}
      >
        {(data.duas || []).map((dua, idx) => {
          const isExpanded = expandedIdx === idx;
          return (
            <TouchableOpacity
              key={idx}
              activeOpacity={0.85}
              onPress={() => setExpandedIdx(isExpanded ? null : idx)}
              style={[
                s.duaCard,
                {
                  backgroundColor: theme.ui.level3,
                  borderColor: isExpanded
                    ? `${theme.accent}44`
                    : theme.ui.level4,
                  width: (data.duas || []).length === 1 ? 290 : 260,
                },
              ]}
            >
              {/* Dua adı */}
              <View style={s.duaHeader}>
                <Ionicons
                  name="sparkles"
                  size={14}
                  color={theme.brand.gold}
                />
                <Text
                  allowFontScaling={false}
                  style={[s.duaName, { color: theme.text.level1 }]}
                  numberOfLines={1}
                >
                  {dua.name}
                </Text>
              </View>

              {/* Arapça metin */}
              <Text
                allowFontScaling={false}
                style={[s.arabicText, { color: theme.brand.gold }]}
              >
                {dua.arabic}
              </Text>

              {/* Okunuş */}
              <Text
                allowFontScaling={false}
                style={[s.transliteration, { color: theme.text.level3 }]}
              >
                {dua.transliteration}
              </Text>

              {/* Anlam (accordion) */}
              {isExpanded && (
                <View
                  style={[
                    s.meaningBox,
                    { borderTopColor: theme.ui.level4 },
                  ]}
                >
                  <Text
                    allowFontScaling={false}
                    style={[s.meaningLabel, { color: theme.accent }]}
                  >
                    Anlamı
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={[s.meaningText, { color: theme.text.level2 }]}
                  >
                    {dua.meaning}
                  </Text>
                </View>
              )}

              {/* Kaynak + Ne zaman */}
              <View style={s.metaRow}>
                {dua.source && (() => {
                  const raw = dua.source as any;
                  const src =
                    typeof raw === "string"
                      ? {
                          type: raw.toLowerCase().includes("suresi") || raw.toLowerCase().includes("ayet") ? "quran" : 
                                raw.toLowerCase().includes("buhari") || raw.toLowerCase().includes("müslim") || raw.toLowerCase().includes("hadis") ? "hadis" : "general",
                          reference: raw,
                        }
                      : (dua.source as any);

                  let sColor = theme.success;
                  let sBg = `${theme.success}18`;
                  let sIcon: keyof typeof Ionicons.glyphMap = "book";

                  if (src.type === "quran") {
                    sColor = "#00C9A7";
                    sBg = "#00C9A718";
                    sIcon = "book-outline";
                  } else if (src.type === "hadith") {
                    sColor = "#4FC3F7";
                    sBg = "#4FC3F718";
                    sIcon = "chatbubbles-outline";
                  } else if (src.type === "scholar") {
                    sColor = "#9B94FF";
                    sBg = "#9B94FF18";
                    sIcon = "person-outline";
                  }

                  const parsedRef = src.type === "quran" ? parseQuranReference(src.reference) : null;

                  const BadgeContent = (
                    <View
                      style={[
                        s.metaBadge,
                        { backgroundColor: sBg },
                      ]}
                    >
                      <Ionicons
                        name={sIcon}
                        size={10}
                        color={sColor}
                      />
                      <Text
                        allowFontScaling={false}
                        style={[s.metaText, { color: sColor }]}
                      >
                        {src.reference}
                      </Text>
                      {parsedRef && (
                        <Ionicons
                          name="chevron-forward"
                          size={10}
                          color={sColor}
                          style={{ marginLeft: 2 }}
                        />
                      )}
                    </View>
                  );

                  if (parsedRef) {
                    return (
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => {
                          router.push({
                            pathname: "/screens/Quran/Sura/Sura",
                            params: {
                              index: parsedRef.suraIndex,
                              targetAyah: parsedRef.targetAyah,
                            },
                          });
                        }}
                      >
                        {BadgeContent}
                      </TouchableOpacity>
                    );
                  }

                  return BadgeContent;
                })()}
                {dua.when_to_read && (
                  <View
                    style={[
                      s.metaBadge,
                      { backgroundColor: `${theme.warning}18` },
                    ]}
                  >
                    <Ionicons
                      name="time"
                      size={10}
                      color={theme.warning}
                    />
                    <Text
                      allowFontScaling={false}
                      style={[s.metaText, { color: theme.warning }]}
                    >
                      {dua.when_to_read}
                    </Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* ── Tavsiyeler ────────────────────────────────────────── */}
      {data.tips && data.tips.length > 0 && (
        <View
          style={[
            s.tipsBox,
            {
              backgroundColor: `${theme.success}12`,
              borderColor: `${theme.success}30`,
            },
          ]}
        >
          <View style={s.tipsHeader}>
            <Ionicons name="bulb" size={16} color={theme.success} />
            <Text
              allowFontScaling={false}
              style={[s.tipsTitle, { color: theme.success }]}
            >
              Tavsiyeler
            </Text>
          </View>
          {data.tips.map((tip, idx) => (
            <View key={idx} style={s.tipRow}>
              <Text style={{ color: theme.success, fontSize: 12 }}>💡</Text>
              <Text
                allowFontScaling={false}
                style={[s.tipText, { color: theme.text.level2 }]}
              >
                {tip}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: 18, overflow: "hidden" },
  // Hero
  hero: { flexDirection: "row", alignItems: "center", padding: 18 },
  heroTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#fff",
    marginBottom: 4,
  },
  heroSummary: {
    fontSize: 12,
    color: "rgba(255,255,255,0.8)",
    lineHeight: 17,
  },
  // Count
  countRow: { paddingHorizontal: 14, paddingTop: 12 },
  countBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  countText: { fontSize: 12, fontWeight: "700" },
  // Dua scroll
  duaScroll: { paddingHorizontal: 14, paddingVertical: 12, gap: 10 },
  duaCard: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
  },
  duaHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 10,
  },
  duaName: { fontSize: 14, fontWeight: "700", flex: 1 },
  arabicText: {
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "right",
    lineHeight: 36,
    marginBottom: 8,
  },
  transliteration: {
    fontSize: 12,
    fontStyle: "italic",
    lineHeight: 18,
    marginBottom: 8,
  },
  meaningBox: { borderTopWidth: 1, paddingTop: 10, marginTop: 4 },
  meaningLabel: { fontSize: 11, fontWeight: "700", marginBottom: 4 },
  meaningText: { fontSize: 13, lineHeight: 20 },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 10,
  },
  metaBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  metaText: { fontSize: 10, fontWeight: "600" },
  // Tips
  tipsBox: {
    margin: 14,
    marginTop: 0,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  tipsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  tipsTitle: { fontSize: 13, fontWeight: "700" },
  tipRow: { flexDirection: "row", gap: 6, marginBottom: 4 },
  tipText: { fontSize: 13, lineHeight: 19, flex: 1 },
});
