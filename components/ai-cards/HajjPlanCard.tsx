// components/ai-cards/HajjPlanCard.tsx
// Hac / Umre planı kartı — hazırlık listesi + günlük program accordion

import { useTheme } from "@/hooks/useTheme";
import { AIHajjPlan } from "@/lib/aiTypes";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const PRIORITY_CONFIG = {
  high: { color: "#FF5370", icon: "alert-circle" as const, label: "Yüksek" },
  medium: { color: "#FFB347", icon: "warning" as const, label: "Orta" },
  low: { color: "#4FC3F7", icon: "information-circle" as const, label: "Düşük" },
};

export default function HajjPlanCard({
  data,
}: {
  data: AIHajjPlan;
}) {
  const theme = useTheme();
  const [expandedDay, setExpandedDay] = useState<number | null>(
    (data.daily_program || [])[0]?.day ?? null,
  );

  return (
    <View style={[s.card, { backgroundColor: theme.ui.level2 }]}>
      {/* ── Hero Header ───────────────────────────────────────── */}
      <LinearGradient
        colors={["#FFB347", "#FF6584"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={s.hero}
      >
        <Ionicons name="navigate" size={28} color="#fff" />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text allowFontScaling={false} style={s.heroTitle}>
            {data.title}
          </Text>
          <Text allowFontScaling={false} style={s.heroSummary}>
            {data.summary}
          </Text>
        </View>
      </LinearGradient>

      {/* ── Hazırlık Listesi ──────────────────────────────────── */}
      {data.preparation && data.preparation.length > 0 && (
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Ionicons name="clipboard" size={16} color={theme.accent} />
            <Text
              allowFontScaling={false}
              style={[s.sectionTitle, { color: theme.text.level1 }]}
            >
              Hazırlık
            </Text>
          </View>
          {data.preparation.map((item, idx) => {
            const priority = PRIORITY_CONFIG[item.priority] || PRIORITY_CONFIG.medium;
            return (
              <View
                key={idx}
                style={[
                  s.prepItem,
                  {
                    backgroundColor: theme.ui.level3,
                    borderLeftColor: priority.color,
                  },
                ]}
              >
                <View style={s.prepHeader}>
                  <Text
                    allowFontScaling={false}
                    style={[s.prepTask, { color: theme.text.level1 }]}
                  >
                    {item.task}
                  </Text>
                  <View
                    style={[
                      s.priorityBadge,
                      { backgroundColor: `${priority.color}22` },
                    ]}
                  >
                    <Ionicons
                      name={priority.icon}
                      size={10}
                      color={priority.color}
                    />
                    <Text
                      allowFontScaling={false}
                      style={[s.priorityText, { color: priority.color }]}
                    >
                      {priority.label}
                    </Text>
                  </View>
                </View>
                <Text
                  allowFontScaling={false}
                  style={[s.prepDetail, { color: theme.text.level3 }]}
                >
                  {item.detail}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      {/* ── Günlük Program (Accordion) ────────────────────────── */}
      {data.daily_program && data.daily_program.length > 0 && (
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Ionicons name="calendar" size={16} color={theme.accent} />
            <Text
              allowFontScaling={false}
              style={[s.sectionTitle, { color: theme.text.level1 }]}
            >
              Günlük Program
            </Text>
          </View>
          {data.daily_program.map((dayItem) => {
            const isOpen = expandedDay === dayItem.day;
            return (
              <View key={dayItem.day}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() =>
                    setExpandedDay(isOpen ? null : dayItem.day)
                  }
                  style={[
                    s.dayHeader,
                    {
                      backgroundColor: isOpen
                        ? `${theme.accent}18`
                        : theme.ui.level3,
                      borderColor: isOpen
                        ? `${theme.accent}44`
                        : theme.ui.level4,
                    },
                  ]}
                >
                  <View
                    style={[
                      s.dayBadge,
                      {
                        backgroundColor: isOpen
                          ? theme.accent
                          : theme.ui.level4,
                      },
                    ]}
                  >
                    <Text allowFontScaling={false} style={s.dayBadgeText}>
                      {dayItem.day}
                    </Text>
                  </View>
                  <Text
                    allowFontScaling={false}
                    style={[
                      s.dayTitle,
                      {
                        color: isOpen
                          ? theme.accent
                          : theme.text.level2,
                      },
                    ]}
                  >
                    {dayItem.title}
                  </Text>
                  <Ionicons
                    name={isOpen ? "chevron-up" : "chevron-down"}
                    size={16}
                    color={isOpen ? theme.accent : theme.text.level4}
                  />
                </TouchableOpacity>

                {isOpen && (
                  <View style={s.activitiesWrap}>
                    {(dayItem.activities || []).map((act, aIdx) => (
                      <View
                        key={aIdx}
                        style={[
                          s.activityRow,
                          { borderLeftColor: theme.accent },
                        ]}
                      >
                        <View
                          style={[
                            s.timeBadge,
                            { backgroundColor: `${theme.accent}18` },
                          ]}
                        >
                          <Text
                            allowFontScaling={false}
                            style={[s.timeText, { color: theme.accent }]}
                          >
                            {act.time}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text
                            allowFontScaling={false}
                            style={[
                              s.activityText,
                              { color: theme.text.level2 },
                            ]}
                          >
                            {act.activity}
                          </Text>
                          {act.location && (
                            <View style={s.locationRow}>
                              <Ionicons
                                name="location"
                                size={11}
                                color={theme.text.level4}
                              />
                              <Text
                                allowFontScaling={false}
                                style={[
                                  s.locationText,
                                  { color: theme.text.level4 },
                                ]}
                              >
                                {act.location}
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })}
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
  // Sections
  section: { paddingHorizontal: 14, paddingTop: 12 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  // Prep
  prepItem: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 3,
  },
  prepHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  prepTask: { fontSize: 14, fontWeight: "700", flex: 1 },
  prepDetail: { fontSize: 12, lineHeight: 18 },
  priorityBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  priorityText: { fontSize: 10, fontWeight: "700" },
  // Day accordion
  dayHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 6,
    gap: 10,
  },
  dayBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  dayBadgeText: { fontSize: 12, fontWeight: "800", color: "#fff" },
  dayTitle: { fontSize: 13, fontWeight: "700", flex: 1 },
  // Activities
  activitiesWrap: { paddingLeft: 20, marginBottom: 10, gap: 6 },
  activityRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderLeftWidth: 2,
    paddingLeft: 12,
    paddingVertical: 6,
  },
  timeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  timeText: { fontSize: 11, fontWeight: "700" },
  activityText: { fontSize: 13, lineHeight: 19 },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 3 },
  locationText: { fontSize: 11 },
  // Tips
  tipsBox: {
    margin: 14,
    marginTop: 4,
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
