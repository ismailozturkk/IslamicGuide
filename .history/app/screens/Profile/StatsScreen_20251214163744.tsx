import { useAppConfig } from "@/context/AppProvider";
import React, { useMemo } from "react";
import { Dimensions, StyleSheet, Text, View } from "react-native";
import { LineChart } from "react-native-chart-kit";

const screenWidth = Dimensions.get("window").width;

const StatsScreen = () => {
  const { settings } = useAppConfig();
  const history = settings.worshipHistory || {};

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
    0
  );

  // Bugünün durumu
  const todayStr = new Date().toISOString().split("T")[0];
  const todayCount = history[todayStr] ? history[todayStr].length : 0;

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>İbadet İstatistikleri</Text>

      {/* --- 1. GRAFİK KARTI --- */}
      <View style={styles.chartCard}>
        <Text style={styles.cardTitle}>Haftalık Performans</Text>
        <LineChart
          data={{
            labels: chartData.labels,
            datasets: [{ data: chartData.data }],
          }}
          width={screenWidth - 60} // Kart padding'ini düşüyoruz
          height={200}
          yAxisLabel=""
          yAxisSuffix=""
          yAxisInterval={1}
          fromZero={true}
          segments={5} // 0-5 arası olduğu için 5 çizgi olsun
          chartConfig={{
            backgroundColor: "#1e293b",
            backgroundGradientFrom: "#1e293b",
            backgroundGradientTo: "#1e293b",
            decimalPlaces: 0, // Ondalık sayı gösterme
            color: (opacity = 1) => `rgba(65, 255, 192, ${opacity})`, // Sizin Teal renginiz
            labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
            style: { borderRadius: 16 },
            propsForDots: {
              r: "6",
              strokeWidth: "2",
              stroke: "#0f172a",
            },
          }}
          bezier // Çizgileri yumuşatır (kıvrımlı yapar)
          style={{
            marginVertical: 8,
            borderRadius: 16,
          }}
        />
      </View>

      {/* --- 2. ÖZET KARTLARI --- */}
      <View style={styles.statsRow}>
        <View style={{ flexDirection: "row" }}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{totalPrayers}</Text>
            <Text style={styles.statLabel}>Toplam Vakit</Text>
            <Text style={styles.statNumber}>{todayCount} / 5</Text>
            <Text style={styles.statLabel}>Bugün</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{totalPrayers}</Text>
            <Text style={styles.statLabel}>Toplam Vakit</Text>
            <Text style={styles.statNumber}>{todayCount} / 5</Text>
            <Text style={styles.statLabel}>Bugün</Text>
          </View>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.cardTitle}>Motivasyon Notu</Text>
          <Text style={{ color: "#94a3b8", marginTop: 10, lineHeight: 22 }}>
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
    flex: 1,
    backgroundColor: "#0f172a",
    paddingHorizontal: 15,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "white",
    marginBottom: 20,
    marginTop: 10,
    textAlign: "center",
  },
  chartCard: {
    backgroundColor: "#1e293b",
    borderRadius: 20,
    padding: 15,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  cardTitle: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 10,
    alignSelf: "flex-start",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
    gap: 15,
  },
  statBox: {
    flex: 1,
    backgroundColor: "#1e293b",
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  statNumber: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#41ffc0c5", // Sizin accent renginiz
  },
  statLabel: {
    color: "#b6c1cd",
    marginTop: 5,
    fontSize: 14,
  },
});
