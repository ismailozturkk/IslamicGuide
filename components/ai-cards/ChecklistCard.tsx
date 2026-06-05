// components/ai-cards/ChecklistCard.tsx
// Kontrol listesi kartı — Hac bavulu, Ramazan hazırlık vb.

import { useTheme } from "@/hooks/useTheme";
import { AIChecklist } from "@/lib/aiTypes";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const CAT_COLORS = [
  "#00C9A7",
  "#6C63FF",
  "#FFB347",
  "#FF6584",
  "#4FC3F7",
  "#9B94FF",
  "#5CDB95",
  "#FFD700",
];

export default function ChecklistCard({
  data,
}: {
  data: AIChecklist;
}) {
  const theme = useTheme();
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const toggleItem = (catIdx: number, itemIdx: number) => {
    const key = `${catIdx}-${itemIdx}`;
    setChecked((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Toplam / tamamlanan sayısı
  const totalItems = (data.categories || []).reduce(
    (sum, cat) => sum + (cat.items || []).length,
    0,
  );
  const checkedCount = Object.values(checked).filter(Boolean).length;

  return (
    <View style={[s.card, { backgroundColor: theme.ui.level2 }]}>
      {/* ── Hero Header ───────────────────────────────────────── */}
      <LinearGradient
        colors={["#5CDB95", "#00C9A7"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={s.hero}
      >
        <Ionicons name="checkbox" size={28} color="#fff" />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text allowFontScaling={false} style={s.heroTitle}>
            {data.title}
          </Text>
          <Text allowFontScaling={false} style={s.heroSummary}>
            {data.summary}
          </Text>
        </View>
      </LinearGradient>

      {/* ── İlerleme Çubuğu ───────────────────────────────────── */}
      <View style={s.progressWrap}>
        <View style={s.progressHeader}>
          <Text
            allowFontScaling={false}
            style={[s.progressLabel, { color: theme.text.level3 }]}
          >
            İlerleme
          </Text>
          <Text
            allowFontScaling={false}
            style={[s.progressCount, { color: theme.accent }]}
          >
            {checkedCount}/{totalItems}
          </Text>
        </View>
        <View
          style={[s.progressBarBg, { backgroundColor: theme.ui.level3 }]}
        >
          <View
            style={[
              s.progressBarFill,
              {
                backgroundColor: theme.success,
                width:
                  totalItems > 0
                    ? `${(checkedCount / totalItems) * 100}%`
                    : "0%",
              },
            ]}
          />
        </View>
      </View>

      {/* ── Kategori Bölümleri ────────────────────────────────── */}
      {(data.categories || []).map((cat, catIdx) => {
        const catColor = CAT_COLORS[catIdx % CAT_COLORS.length];
        return (
          <View key={catIdx} style={s.catSection}>
            <View style={s.catHeader}>
              <View
                style={[s.catDot, { backgroundColor: catColor }]}
              />
              <Text
                allowFontScaling={false}
                style={[s.catName, { color: theme.text.level1 }]}
              >
                {cat.name}
              </Text>
              <View
                style={[
                  s.catCount,
                  { backgroundColor: `${catColor}22` },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[s.catCountText, { color: catColor }]}
                >
                  {(cat.items || []).length}
                </Text>
              </View>
            </View>

            {(cat.items || []).map((item, itemIdx) => {
              const key = `${catIdx}-${itemIdx}`;
              const isDone = !!checked[key];
              return (
                <TouchableOpacity
                  key={itemIdx}
                  activeOpacity={0.7}
                  onPress={() => toggleItem(catIdx, itemIdx)}
                  style={[
                    s.checkItem,
                    {
                      backgroundColor: isDone
                        ? `${theme.success}12`
                        : theme.ui.level3,
                      borderColor: isDone
                        ? `${theme.success}44`
                        : theme.ui.level4,
                    },
                  ]}
                >
                  <Ionicons
                    name={isDone ? "checkbox" : "square-outline"}
                    size={20}
                    color={isDone ? theme.success : theme.text.level4}
                  />
                  <Text
                    allowFontScaling={false}
                    style={[
                      s.checkText,
                      {
                        color: isDone
                          ? theme.text.level3
                          : theme.text.level1,
                        textDecorationLine: isDone
                          ? "line-through"
                          : "none",
                      },
                    ]}
                  >
                    {item.text}
                  </Text>
                  {item.is_essential && (
                    <View
                      style={[
                        s.essentialBadge,
                        { backgroundColor: `${theme.error}22` },
                      ]}
                    >
                      <Text
                        allowFontScaling={false}
                        style={[
                          s.essentialText,
                          { color: theme.error },
                        ]}
                      >
                        Zorunlu
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        );
      })}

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
  // Progress
  progressWrap: { paddingHorizontal: 14, paddingTop: 14 },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  progressLabel: { fontSize: 12, fontWeight: "600" },
  progressCount: { fontSize: 12, fontWeight: "800" },
  progressBarBg: { height: 6, borderRadius: 3, overflow: "hidden" },
  progressBarFill: { height: "100%", borderRadius: 3 },
  // Category
  catSection: { paddingHorizontal: 14, paddingTop: 14 },
  catHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  catDot: { width: 8, height: 8, borderRadius: 4 },
  catName: { fontSize: 14, fontWeight: "700", flex: 1 },
  catCount: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  catCountText: { fontSize: 11, fontWeight: "700" },
  // Check item
  checkItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 6,
  },
  checkText: { fontSize: 13, flex: 1 },
  essentialBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  essentialText: { fontSize: 10, fontWeight: "800" },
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
