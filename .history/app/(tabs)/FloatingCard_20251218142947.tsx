import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

const { width } = Dimensions.get("window");

// Örnek Veri Seti (Sizin JSON veriniz buraya gelecek)
const AYETLER = [
  {
    id: 1,
    text: "Şüphesiz Allah, sabredenlerle beraberdir.",
    surah: "Bakara, 153",
  },
  {
    id: 2,
    text: "Kalpler ancak Allah'ı anmakla huzur bulur.",
    surah: "Rad, 28",
  },
  {
    id: 3,
    text: "Allah size yeter. O ne güzel vekildir.",
    surah: "Al-i İmran, 173",
  },
  {
    id: 4,
    text: "Rabbin, kendisinden başkasına asla ibadet etmemenizi emretti.",
    surah: "İsra, 23",
  },
  {
    id: 5,
    text: "Sizin hayır bildiğinizde şer, şer bildiğinizde hayır olabilir.",
    surah: "Bakara, 216",
  },
  {
    id: 6,
    text: "Elbette zorlukla beraber bir kolaylık vardır.",
    surah: "İnşirah, 5",
  },
];

// --- YÜZEN KART BİLEŞENİ ---
const FloatingCard = ({ item, index }) => {
  // Animasyon değeri (0'dan başlar)
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Rastgelelik Oluşturma
    // Her kartın hızı (duration) ve başlama zamanı (delay) farklı olsun ki doğal dursun.
    const randomDuration = 3000 + Math.random() * 2000; // 3000ms ile 5000ms arası
    const randomDelay = Math.random() * 1000; // 0 ile 1000ms arası gecikme

    // Animasyon Döngüsü: Yukarı -> Aşağı -> Tekrarla
    const floatingLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1, // Yukarı çık
          duration: randomDuration,
          easing: Easing.inOut(Easing.sin), // Yumuşak geçiş (Sinüs dalgası)
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0, // Aşağı in
          duration: randomDuration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    // Gecikmeli başlat
    setTimeout(() => {
      floatingLoop.start();
    }, randomDelay);
  }, []);

  // 0-1 değerini Y ekseninde harekete (-10px ile +10px) çeviriyoruz
  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -15], // 15 birim yukarı kayar
  });

  return (
    <Animated.View
      style={[styles.cardContainer, { transform: [{ translateY }] }]}
    >
      {/* Hafif şeffaf arka plan (Glass effect) */}
      <View style={styles.glassCard}>
        <Text style={styles.ayetText}>"{item.text}"</Text>
        <Text style={styles.surahText}>— {item.surah}</Text>
      </View>
    </Animated.View>
  );
};

export default function App() {
  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Mistik Arka Plan (Lacivertten Siyaha) */}
      <LinearGradient
        colors={["#1e3c72", "#2a5298", "#000000"]}
        style={styles.background}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.headerTitle}>Huzur Ayetleri</Text>
        <Text style={styles.headerSubtitle}>Kalplere şifa...</Text>

        {AYETLER.map((item, index) => (
          <FloatingCard key={item.id} item={item} index={index} />
        ))}

        {/* Alt boşluk */}
        <View style={{ height: 50 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: "100%",
  },
  scrollContent: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  headerTitle: {
    fontSize: 28,
    color: "#fff",
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 5,
    opacity: 0.9,
  },
  headerSubtitle: {
    fontSize: 16,
    color: "#aaccff",
    textAlign: "center",
    marginBottom: 30,
    fontStyle: "italic",
  },
  cardContainer: {
    marginBottom: 20,
    alignItems: "center",
  },
  glassCard: {
    width: width * 0.9,
    padding: 25,
    borderRadius: 20,
    // --- Glassmorphism (Buzlu Cam) Hilesi ---
    backgroundColor: "rgba(255, 255, 255, 0.1)", // Çok şeffaf beyaz
    borderColor: "rgba(255, 255, 255, 0.2)", // Biraz daha belirgin kenarlık
    borderWidth: 1,
    // Gölge ayarları
    shadowColor: "#fff",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 5,
  },
  ayetText: {
    fontSize: 18,
    color: "#fff",
    textAlign: "center",
    lineHeight: 28,
    fontWeight: "500",
    fontFamily: "System", // İsterseniz özel font ekleyebilirsiniz
  },
  surahText: {
    fontSize: 14,
    color: "#aaccff",
    textAlign: "right",
    marginTop: 15,
    fontWeight: "bold",
  },
});
