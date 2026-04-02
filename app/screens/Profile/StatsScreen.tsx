import React, { useMemo } from "react";
import { Dimensions, StyleSheet, Text, View } from "react-native";
import { LineChart } from "react-native-chart-kit";
import { useWorship } from "../../../context/WorshipContext";
import { useTheme } from "@/hooks/useTheme";

const screenWidth = Dimensions.get("window").width;

const StatsScreen = () => {
  const { worshipState } = useWorship();
  const history = worshipState.worshipHistory || {};
  const theme = useTheme();

  // --- VERİ İŞLEME MANTIĞI ---
  // Son 7 günün verilerini hesapla
  const chartData = useMemo(() => {
    const labels = [];
    const data = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);

      // Tarih formatı: YYYY-MM-DD
      const dateStr = d.toISOString().split("T")[0];

      // Grafik altındaki yazılar (Pzt, Sal vb.)
      const dayName = d.toLocaleDateString("tr-TR", { weekday: "short" });
      labels.push(dayName);

      // O tarihteki namaz sayısı (0 ile 5 arası)
      const count = history[dateStr] ? history[dateStr].length : 0;
      data.push(count);
    }

    return { labels, data };
  }, [history]);

  // Toplam kılınan namaz sayısı
  const totalPrayers = Object.values(history).reduce(
    (acc, curr) => acc + curr.length,
    0,
  );

  // Bugünün durumu
  const todayStr = new Date().toISOString().split("T")[0];
  const todayCount = history[todayStr] ? history[todayStr].length : 0;

  return (
    <View style={styles.container}>
      <Text allowFontScaling={false} style={[styles.headerTitle, { color: theme.text.level1 }]}>
        İbadet İstatistikleri
      </Text>

      {/* --- 1. GRAFİK KARTI --- */}
      <View style={styles.chartCard}>
        <LineChart
          data={{
            labels: chartData.labels,
            datasets: [{ data: chartData.data }],
          }}
          width={250} // Kart padding'ini düşüyoruz
          height={170}
          yAxisLabel=""
          yAxisSuffix=""
          yAxisInterval={1} // Y ekseninde 0.5 aralıklarla çizgi
          fromZero={true}
          segments={5} // 0-5 arası olduğu için 5 çizgi olsun
          chartConfig={{
            backgroundGradientFrom: theme.ui.level1,
            backgroundGradientTo: theme.ui.level2,
            decimalPlaces: 0, // Ondalık sayı gösterme
            color: (opacity = 1) => theme.accent, // Tema brand rengi
            labelColor: (opacity = 1) => theme.text.level2,
            style: { borderRadius: 16 },
            propsForDots: {
              r: "4",
              strokeWidth: "2",
              stroke: theme.ui.level1,
            },
          }}
          bezier // Çizgileri yumuşatır (kıvrımlı yapar)
          style={{
            borderRadius: 15,
          }}
        />
      </View>

      {/* --- 2. ÖZET KARTLARI --- */}
      <View style={styles.statsRow}>
        <View style={[styles.statBox, { flexDirection: "row", padding: 5, backgroundColor: theme.ui.level2 }]}>
          <View style={[styles.statBox, { backgroundColor: theme.ui.level2 }]}>
            <Text allowFontScaling={false} style={[styles.statNumber, { color: theme.accent }]}>
              {totalPrayers}
            </Text>
            <Text allowFontScaling={false} style={[styles.statLabel, { color: theme.text.level3 }]}>
              Kılınan
            </Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: theme.ui.level2 }]}>
            <Text allowFontScaling={false} style={[styles.statNumber, { color: theme.accent }]}>
              {todayCount} / 5
            </Text>
            <Text allowFontScaling={false} style={[styles.statLabel, { color: theme.text.level3 }]}>
              Bugün
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.statBox,
            { paddingHorizontal: 15, paddingVertical: 5, backgroundColor: theme.ui.level2 },
          ]}
        >
          <Text allowFontScaling={false} style={[styles.cardTitle, { color: theme.text.level1 }]}>
            Motivasyon Notu
          </Text>
          <Text
            allowFontScaling={false}
            style={{ color: theme.text.level3, fontSize: 12 }}
          >
            "Amellerin en sevimlisi, az da olsa devamlı olanıdır." (Hadis-i
            Şerif)
          </Text>
        </View>
      </View>
    </View>
  );
};

export default StatsScreen;

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 15,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 5,
    marginTop: 10,
    textAlign: "center",
  },
  chartCard: {
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 10,
    alignItems: "center",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    alignSelf: "flex-start",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
    gap: 5,
  },
  statBox: {
    flex: 1,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  statNumber: {
    fontSize: 18,
    fontWeight: "bold",
  },
  statLabel: {
    fontSize: 12,
    textAlign: "center",
  },
});
