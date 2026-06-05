// components/ai-cards/IslamicComparisonCard.tsx
// Fıkhi karşılaştırma kartı — metrik tablosu + sonuç kutusu

import { useTheme } from "@/hooks/useTheme";
import { AIIslamicComparison } from "@/lib/aiTypes";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

const ITEM_COLORS = [
  "#6C63FF",
  "#00C9A7",
  "#FF6584",
  "#FFB347",
  "#4FC3F7",
  "#9B94FF",
];

export default function IslamicComparisonCard({
  data,
}: {
  data: AIIslamicComparison;
}) {
  const theme = useTheme();
  const items = data.items || [];
  const metrics = data.metrics || [];

  return (
    <View style={[s.card, { backgroundColor: theme.ui.level2 }]}>
      {/* ── Hero Header ───────────────────────────────────────── */}
      <LinearGradient
        colors={["#9B94FF", "#6C63FF"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={s.hero}
      >
        <Ionicons name="git-compare" size={28} color="#fff" />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text allowFontScaling={false} style={s.heroTitle}>
            {data.title}
          </Text>
          <Text allowFontScaling={false} style={s.heroSummary}>
            {data.summary}
          </Text>
        </View>
      </LinearGradient>

      {/* ── Karşılaştırma Öğeleri Badge'leri ───────────────────── */}
      <View style={s.itemsRow}>
        {items.map((item, idx) => (
          <View
            key={idx}
            style={[
              s.itemBadge,
              { backgroundColor: `${ITEM_COLORS[idx % ITEM_COLORS.length]}22` },
            ]}
          >
            <View
              style={[
                s.itemDot,
                { backgroundColor: ITEM_COLORS[idx % ITEM_COLORS.length] },
              ]}
            />
            <Text
              allowFontScaling={false}
              style={[
                s.itemText,
                { color: ITEM_COLORS[idx % ITEM_COLORS.length] },
              ]}
            >
              {item}
            </Text>
          </View>
        ))}
      </View>

      {/* ── Metrik Tablosu ────────────────────────────────────── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.tableScroll}
      >
        <View style={s.tableWrap}>
          {/* Başlık satırı */}
          <View
            style={[
              s.tableRow,
              s.tableHeaderRow,
              { backgroundColor: theme.ui.level3 },
            ]}
          >
            <View style={[s.tableCell, s.labelCell]}>
              <Text
                allowFontScaling={false}
                style={[s.tableHeaderText, { color: theme.text.level4 }]}
              >
                Kriter
              </Text>
            </View>
            {items.map((item, idx) => (
              <View key={idx} style={s.tableCell}>
                <Text
                  allowFontScaling={false}
                  style={[
                    s.tableHeaderText,
                    { color: ITEM_COLORS[idx % ITEM_COLORS.length] },
                  ]}
                >
                  {item}
                </Text>
              </View>
            ))}
          </View>

          {/* Veri satırları */}
          {metrics.map((metric, mIdx) => (
            <View
              key={mIdx}
              style={[
                s.tableRow,
                {
                  backgroundColor:
                    mIdx % 2 === 0 ? "transparent" : `${theme.ui.level3}66`,
                },
              ]}
            >
              <View style={[s.tableCell, s.labelCell]}>
                <Text
                  allowFontScaling={false}
                  style={[s.metricLabel, { color: theme.text.level2 }]}
                >
                  {metric.label}
                </Text>
              </View>
              {items.map((item, idx) => {
                const val = metric.values?.[item];
                return (
                  <View key={idx} style={s.tableCell}>
                    <Text
                      allowFontScaling={false}
                      style={[s.metricValue, { color: theme.text.level1 }]}
                    >
                      {val != null ? String(val) : "—"}
                    </Text>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>

      {/* ── Sonuç Kutusu ──────────────────────────────────────── */}
      {data.conclusion && (
        <View
          style={[
            s.conclusionBox,
            {
              backgroundColor: `${theme.accent}12`,
              borderColor: `${theme.accent}30`,
            },
          ]}
        >
          <View style={s.conclusionHeader}>
            <Ionicons
              name="checkmark-done-circle"
              size={16}
              color={theme.accent}
            />
            <Text
              allowFontScaling={false}
              style={[s.conclusionTitle, { color: theme.accent }]}
            >
              Sonuç
            </Text>
          </View>
          <Text
            allowFontScaling={false}
            style={[s.conclusionText, { color: theme.text.level2 }]}
          >
            {data.conclusion}
          </Text>
        </View>
      )}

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
  hero: { flexDirection: "row", alignItems: "center", padding: 18 },
  heroTitle: { fontSize: 17, fontWeight: "800", color: "#fff", marginBottom: 4 },
  heroSummary: { fontSize: 12, color: "rgba(255,255,255,0.8)", lineHeight: 17 },
  // Items
  itemsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 14,
  },
  itemBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  itemDot: { width: 8, height: 8, borderRadius: 4 },
  itemText: { fontSize: 13, fontWeight: "700" },
  // Table
  tableScroll: { paddingHorizontal: 14, paddingVertical: 12 },
  tableWrap: { minWidth: 300 },
  tableRow: {
    flexDirection: "row",
    borderRadius: 8,
    overflow: "hidden",
  },
  tableHeaderRow: { borderRadius: 10, marginBottom: 4 },
  tableCell: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  labelCell: { flex: 1.3, alignItems: "flex-start" },
  tableHeaderText: { fontSize: 12, fontWeight: "800" },
  metricLabel: { fontSize: 12, fontWeight: "600" },
  metricValue: { fontSize: 12, fontWeight: "500", textAlign: "center" },
  // Conclusion
  conclusionBox: {
    marginHorizontal: 14,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  conclusionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  conclusionTitle: { fontSize: 13, fontWeight: "700" },
  conclusionText: { fontSize: 13, lineHeight: 20 },
  // Tips
  tipsBox: {
    margin: 14,
    marginTop: 10,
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
