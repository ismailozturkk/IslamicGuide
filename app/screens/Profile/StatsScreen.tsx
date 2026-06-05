import { useTheme } from "@/hooks/useTheme";
import React, { useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useWorship } from "../../../context/WorshipContext";

function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

type Period = "Hafta" | "Ay" | "Yıl";

const AYLAR = [
  "Oca",
  "Şub",
  "Mar",
  "Nis",
  "May",
  "Haz",
  "Tem",
  "Ağu",
  "Eyl",
  "Eki",
  "Kas",
  "Ara",
];

// ──────────────────────────────────────────────
// Özel Bar Chart — kütüphane bağımlılığı yok
// ──────────────────────────────────────────────
const BAR_H = 80; // piksel olarak max bar yüksekliği

interface BarChartProps {
  labels: string[];
  values: number[];
  maxVal: number;
  accent: string;
  labelColor: string;
  gridColor: string;
  barColor: (v: number, max: number) => string;
  barWidth: number;
  gap: number;
}

const MiniBarChart: React.FC<BarChartProps> = ({
  labels,
  values,
  maxVal,
  accent,
  labelColor,
  gridColor,
  barColor,
  barWidth,
  gap,
}) => {
  const safeMax = maxVal === 0 ? 1 : maxVal;
  return (
    <View style={{ flex: 1 }}>
      {/* Çubuklar */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-end",
          height: BAR_H,
          gap,
        }}
      >
        {values.map((v, i) => {
          const h = Math.max((v / safeMax) * BAR_H, v > 0 ? 4 : 1);
          return (
            <View
              key={i}
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "flex-end",
              }}
            >
              <View
                style={{
                  width: barWidth,
                  height: h,
                  borderRadius: 3,
                  backgroundColor: barColor(v, safeMax),
                  opacity: v === 0 ? 0.2 : 1,
                }}
              />
            </View>
          );
        })}
      </View>
      {/* Etiketler */}
      <View style={{ flexDirection: "row", gap, marginTop: 4 }}>
        {labels.map((lbl, i) => (
          <View key={i} style={{ flex: 1, alignItems: "center" }}>
            <Text
              allowFontScaling={false}
              style={{ fontSize: 8, color: labelColor, textAlign: "center" }}
              numberOfLines={1}
            >
              {lbl}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};

// ──────────────────────────────────────────────
// Ana Ekran
// ──────────────────────────────────────────────
const StatsScreen = () => {
  const { worshipState } = useWorship();
  const history = worshipState.worshipHistory || {};
  const theme = useTheme();
  const [period, setPeriod] = useState<Period>("Hafta");

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const todayCount = (history[localDateKey(today)] || []).length;

  const totalPrayers = Object.values(history).reduce(
    (a, c) => a + (c as number[]).length,
    0,
  );

  const streak = useMemo(() => {
    let s = 0;
    const d = new Date(today);
    while (((history[localDateKey(d)] as number[]) || []).length === 5) {
      s++;
      d.setDate(d.getDate() - 1);
    }
    return s;
  }, [history]);

  const yearPct = useMemo(() => {
    let total = 0,
      max = 0;
    const y = today.getFullYear();
    for (let m = 0; m < 12; m++) {
      const days = new Date(y, m + 1, 0).getDate();
      for (let d = 1; d <= days; d++) {
        const dd = new Date(y, m, d);
        if (dd <= today) {
          total += (history[localDateKey(dd)] || []).length;
          max += 5;
        }
      }
    }
    return max ? Math.round((total / max) * 100) : 0;
  }, [history]);

  // Grafik verisi
  const { labels, values, maxVal, scrollable } = useMemo(() => {
    const lbs: string[] = [];
    const vals: number[] = [];

    if (period === "Hafta") {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(
          today.getFullYear(),
          today.getMonth(),
          today.getDate() - i,
        );
        lbs.push(d.toLocaleDateString("tr-TR", { weekday: "short" }));
        vals.push((history[localDateKey(d)] || []).length);
      }
      return { labels: lbs, values: vals, maxVal: 5, scrollable: false };
    } else if (period === "Ay") {
      for (let i = 29; i >= 0; i--) {
        const d = new Date(
          today.getFullYear(),
          today.getMonth(),
          today.getDate() - i,
        );
        const idx = 29 - i;
        // Her 5 günde bir etiket, diğerleri boş
        lbs.push(idx % 5 === 0 || i === 0 ? String(d.getDate()) : "");
        vals.push((history[localDateKey(d)] || []).length);
      }
      return { labels: lbs, values: vals, maxVal: 5, scrollable: true };
    } else {
      const y = today.getFullYear();
      let mxV = 0;
      for (let m = 0; m < 12; m++) {
        const days = new Date(y, m + 1, 0).getDate();
        let total = 0;
        for (let d = 1; d <= days; d++) {
          const dd = new Date(y, m, d);
          if (dd <= today) total += (history[localDateKey(dd)] || []).length;
        }
        if (total > mxV) mxV = total;
        lbs.push(AYLAR[m]);
        vals.push(total);
      }
      return {
        labels: lbs,
        values: vals,
        maxVal: Math.max(mxV, 1),
        scrollable: false,
      };
    }
  }, [history, period]);

  const motivationColor =
    todayCount === 5
      ? theme.success
      : todayCount >= 3
        ? theme.warning
        : todayCount >= 1
          ? theme.brand.cyan
          : theme.text.level5;

  const motivationText =
    todayCount === 5
      ? "Maşallah 🌟"
      : todayCount >= 3
        ? "Devam et 💪"
        : todayCount >= 1
          ? "Namaza koş 🤲"
          : "Güne namazla başla ⏰";

  const barColorFn = (v: number, max: number) => {
    if (max <= 5) {
      // 0-5 skalası (namaz sayısı)
      return v === 5
        ? theme.success
        : v >= 4
          ? theme.brand.emerald
          : v >= 3
            ? theme.brand.cyan
            : v >= 2
              ? theme.warning
              : theme.error;
    }
    // Yıllık toplam
    const ratio = v / max;
    return ratio >= 0.8
      ? theme.success
      : ratio >= 0.4
        ? theme.accent
        : ratio > 0
          ? theme.brand.cyan
          : theme.ui.level4;
  };

  return (
    <View style={styles.outer}>
      <View style={styles.container}>
        {/* ─── Üst Satır: Bugün + Hadis ─── */}
        <View style={styles.topRow}>
          {/* Bugün */}
          <View
            style={[
              styles.card,
              styles.todayCard,
              {
                backgroundColor: theme.ui.level2,
                borderColor: theme.ui.level3,
              },
            ]}
          >
            <Text
              allowFontScaling={false}
              style={[styles.cardLabel, { color: theme.text.level5 }]}
            >
              BUGÜN
            </Text>
            <View style={styles.dotsRow}>
              {[0, 1, 2, 3, 4].map((i) => (
                <View
                  key={i}
                  style={[
                    styles.dot,
                    {
                      backgroundColor:
                        i < todayCount ? theme.success : theme.ui.level4,
                    },
                  ]}
                />
              ))}
            </View>
            <Text
              allowFontScaling={false}
              style={[styles.bigNum, { color: theme.text.level1 }]}
            >
              {todayCount}/5
            </Text>
            <Text
              allowFontScaling={false}
              style={[styles.tinyText, { color: motivationColor }]}
            >
              {motivationText}
            </Text>
          </View>

          {/* Hadis */}
          <View
            style={[
              styles.card,
              styles.hadithCard,
              {
                backgroundColor: theme.ui.level2,
                borderColor: theme.ui.level3,
                borderLeftWidth: 2,
                borderLeftColor: theme.accent,
              },
            ]}
          >
            <Text
              allowFontScaling={false}
              style={[styles.cardLabel, { color: theme.text.level5 }]}
            >
              HADİS
            </Text>
            <Text
              allowFontScaling={false}
              style={[styles.hadithText, { color: theme.text.level4 }]}
            >
              "Amellerin en sevimlisi, az da olsa devamlı olanıdır."
            </Text>
            <Text
              allowFontScaling={false}
              style={[styles.hadithSource, { color: theme.text.level5 }]}
            >
              — Hadis-i Şerif
            </Text>
          </View>
        </View>

        {/* ─── Alt Satır: Grafik + Stat Sütunu ─── */}
        <View style={styles.bottomRow}>
          {/* Grafik kartı */}
          <View
            style={[
              styles.card,
              styles.chartCard,
              {
                backgroundColor: theme.ui.level2,
                borderColor: theme.ui.level3,
              },
            ]}
          >
            {/* Dönem seçici */}
            <View style={[styles.tabs, { backgroundColor: theme.ui.level3 }]}>
              {(["Hafta", "Ay", "Yıl"] as Period[]).map((p) => (
                <TouchableOpacity
                  key={p}
                  style={[
                    styles.tab,
                    period === p && { backgroundColor: theme.ui.level4 },
                  ]}
                  onPress={() => setPeriod(p)}
                  activeOpacity={0.7}
                >
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.tabText,
                      {
                        color:
                          period === p ? theme.text.level1 : theme.text.level4,
                      },
                    ]}
                  >
                    {p}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Bar grafik — ScrollView yalnız Ay modunda aktif */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              scrollEnabled={scrollable}
              contentContainerStyle={{ flexGrow: 1 }}
              style={styles.chartScroll}
            >
              <MiniBarChart
                labels={labels}
                values={values}
                maxVal={maxVal}
                accent={theme.accent}
                labelColor={theme.text.level5}
                gridColor={theme.ui.level3}
                barColor={barColorFn}
                barWidth={period === "Ay" ? 5 : period === "Yıl" ? 16 : 24}
                gap={period === "Ay" ? 2 : 4}
              />
            </ScrollView>
          </View>

          {/* 3 Stat sütunu */}
          <View style={styles.statsCol}>
            {[
              {
                val: String(totalPrayers),
                label: "Toplam",
                color: theme.accent,
              },
              {
                val: `${streak}${streak >= 7 ? "🔥" : streak >= 3 ? "⚡" : ""}`,
                label: "Seri",
                color: streak > 0 ? theme.warning : theme.text.level4,
              },
              {
                val: `%${yearPct}`,
                label: "Yıllık",
                color:
                  yearPct >= 80
                    ? theme.success
                    : yearPct >= 40
                      ? theme.brand.cyan
                      : theme.text.level4,
              },
            ].map((item, idx) => (
              <View
                key={idx}
                style={[
                  styles.miniCard,
                  {
                    backgroundColor: theme.ui.level2,
                    borderColor: theme.ui.level3,
                  },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.miniVal, { color: item.color }]}
                >
                  {item.val}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.miniLabel, { color: theme.text.level5 }]}
                >
                  {item.label}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
};

export default StatsScreen;

const styles = StyleSheet.create({
  outer: {
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 8,
    paddingBottom: 28,
  },
  container: { gap: 8, width: "90%" },

  // Üst satır
  topRow: { gap: 8 },
  card: { borderRadius: 14, borderWidth: 1 },

  todayCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
    minHeight: 44,
  },
  cardLabel: { fontSize: 9, fontWeight: "700", letterSpacing: 1.2 },
  dotsRow: { flexDirection: "row", gap: 5, marginTop: 2 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  bigNum: { fontSize: 20, fontWeight: "800" },
  tinyText: { fontSize: 11, fontWeight: "600", lineHeight: 15 },

  hadithCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
    minHeight: 44,
  },
  hadithText: { fontSize: 10, fontStyle: "italic", lineHeight: 15 },
  hadithSource: { fontSize: 9, fontWeight: "500" },

  // Alt satır
  bottomRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "stretch",
    minHeight: 138,
  },

  chartCard: { flex: 3, padding: 10, minHeight: 138 },
  tabs: {
    flexDirection: "row",
    borderRadius: 9,
    padding: 3,
    gap: 2,
    marginBottom: 8,
  },
  tab: { flex: 1, paddingVertical: 4, borderRadius: 7, alignItems: "center" },
  tabText: { fontSize: 10, fontWeight: "600" },
  chartScroll: { flexGrow: 0, minHeight: 104 },

  statsCol: { flex: 1, gap: 6, minHeight: 138 },
  miniCard: {
    flex: 1,
    minHeight: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  miniVal: { fontSize: 15, fontWeight: "800" },
  miniLabel: { fontSize: 9, fontWeight: "500", marginTop: 1 },
});
