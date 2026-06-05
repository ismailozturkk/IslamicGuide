// components/ai-cards/PrayerGuideCard.tsx
// Namaz / Abdest rehberi kartı — adım adım görsel anlatım

import { useTheme } from "@/hooks/useTheme";
import { AIPrayerGuide } from "@/lib/aiTypes";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

const STEP_COLORS = [
  "#6C63FF",
  "#00C9A7",
  "#FF6584",
  "#4FC3F7",
  "#FFB347",
  "#9B94FF",
  "#5CDB95",
  "#FFD700",
  "#FF5370",
  "#38BDF8",
];

const ICON_MAP: Record<string, keyof typeof Ionicons.glyphMap> = {
  heart: "heart",
  hand: "hand-left",
  "hand-left": "hand-left",
  "hand-right": "hand-right",
  water: "water",
  eye: "eye",
  ear: "ear",
  body: "body",
  head: "happy",
  foot: "footsteps",
  pray: "moon",
  moon: "moon",
  star: "star",
  book: "book",
  checkmark: "checkmark-circle",
  default: "ellipse",
};

export default function PrayerGuideCard({
  data,
}: {
  data: AIPrayerGuide;
}) {
  const theme = useTheme();

  const getIcon = (iconKey?: string): keyof typeof Ionicons.glyphMap => {
    if (!iconKey) return "ellipse";
    return ICON_MAP[iconKey] || "ellipse";
  };

  return (
    <View style={[s.card, { backgroundColor: theme.ui.level2 }]}>
      {/* ── Hero Header ───────────────────────────────────────── */}
      <LinearGradient
        colors={["#6C63FF", "#9B94FF"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={s.hero}
      >
        <Ionicons name="book" size={28} color="#fff" />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text allowFontScaling={false} style={s.heroTitle}>
            {data.title}
          </Text>
          <Text allowFontScaling={false} style={s.heroSummary}>
            {data.summary}
          </Text>
        </View>
      </LinearGradient>

      {/* ── Adımlar ───────────────────────────────────────────── */}
      <View style={s.stepsWrap}>
        {(data.steps || []).map((step, idx) => {
          const color = STEP_COLORS[idx % STEP_COLORS.length];
          return (
            <View key={idx} style={s.stepRow}>
              {/* Sol: numara + çizgi */}
              <View style={s.stepLeft}>
                <View style={[s.stepNumBadge, { backgroundColor: `${color}22` }]}>
                  <Text
                    allowFontScaling={false}
                    style={[s.stepNum, { color }]}
                  >
                    {step.order || idx + 1}
                  </Text>
                </View>
                {idx < (data.steps || []).length - 1 && (
                  <View style={[s.stepLine, { backgroundColor: `${color}30` }]} />
                )}
              </View>
              {/* Sağ: içerik */}
              <View
                style={[
                  s.stepContent,
                  {
                    backgroundColor: theme.ui.level3,
                    borderColor: `${color}22`,
                  },
                ]}
              >
                <View style={s.stepHeader}>
                  <Ionicons
                    name={getIcon(step.icon)}
                    size={16}
                    color={color}
                    style={{ marginRight: 8 }}
                  />
                  <Text
                    allowFontScaling={false}
                    style={[s.stepTitle, { color: theme.text.level1 }]}
                  >
                    {step.title}
                  </Text>
                </View>
                <Text
                  allowFontScaling={false}
                  style={[s.stepDesc, { color: theme.text.level3 }]}
                >
                  {step.description}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      {/* ── Önemli Notlar ─────────────────────────────────────── */}
      {data.important_notes && data.important_notes.length > 0 && (
        <View
          style={[
            s.notesBox,
            {
              backgroundColor: `${theme.warning}12`,
              borderColor: `${theme.warning}30`,
            },
          ]}
        >
          <View style={s.notesHeader}>
            <Ionicons name="warning" size={16} color={theme.warning} />
            <Text
              allowFontScaling={false}
              style={[s.notesTitle, { color: theme.warning }]}
            >
              Önemli Notlar
            </Text>
          </View>
          {data.important_notes.map((note, idx) => (
            <View key={idx} style={s.noteRow}>
              <Text style={[s.noteBullet, { color: theme.warning }]}>•</Text>
              <Text
                allowFontScaling={false}
                style={[s.noteText, { color: theme.text.level2 }]}
              >
                {note}
              </Text>
            </View>
          ))}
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
              <Text style={[s.tipBullet, { color: theme.success }]}>💡</Text>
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
  hero: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
  },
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
  // Steps
  stepsWrap: { padding: 14, gap: 0 },
  stepRow: { flexDirection: "row", minHeight: 60 },
  stepLeft: { alignItems: "center", width: 40 },
  stepNumBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNum: { fontSize: 13, fontWeight: "800" },
  stepLine: { flex: 1, width: 2, marginVertical: 4 },
  stepContent: {
    flex: 1,
    borderRadius: 14,
    padding: 12,
    marginLeft: 8,
    marginBottom: 8,
    borderWidth: 1,
  },
  stepHeader: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  stepTitle: { fontSize: 14, fontWeight: "700" },
  stepDesc: { fontSize: 13, lineHeight: 19 },
  // Notes
  notesBox: {
    marginHorizontal: 14,
    marginBottom: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  notesHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  notesTitle: { fontSize: 13, fontWeight: "700" },
  noteRow: { flexDirection: "row", gap: 6, marginBottom: 4 },
  noteBullet: { fontSize: 14 },
  noteText: { fontSize: 13, lineHeight: 19, flex: 1 },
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
  tipBullet: { fontSize: 12 },
  tipText: { fontSize: 13, lineHeight: 19, flex: 1 },
});
