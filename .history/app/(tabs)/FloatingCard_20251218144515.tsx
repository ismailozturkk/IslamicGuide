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

// 1. ADIM: Veri Seti (Ayetler)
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

// 2. ADIM: Yüzen Kart Bileşeni (Güncellenmiş: Yatay + Dikey Hareket)
const FloatingCard = ({ item }) => {
  // İki ayrı animasyon değeri: Biri Yükseklik (Y), Biri Yatay (X) için
  const floatY = useRef(new Animated.Value(0)).current;
  const floatX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Rastgelelik: Her kart farklı hızda hareket etsin
    const durationY = 3000 + Math.random() * 2000; // Y hızı
    const durationX = 4000 + Math.random() * 3000; // X hızı (farklı olsun ki çapraz gitmesin)
    const delay = Math.random() * 1000; // Başlama gecikmesi

    // 1. Döngü: Yukarı - Aşağı
    const loopY = Animated.loop(
      Animated.sequence([
        Animated.timing(floatY, {
          toValue: 1,
          duration: durationY,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatY, {
          toValue: 0,
          duration: durationY,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    // 2. Döngü: Sağa - Sola
    const loopX = Animated.loop(
      Animated.sequence([
        Animated.timing(floatX, {
          toValue: 1,
          duration: durationX,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(floatX, {
          toValue: 0,
          duration: durationX,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    // Animasyonları başlat
    setTimeout(() => {
      loopY.start();
      loopX.start();
    }, delay);
  }, []);

  // Hareket interpolasyonları
  const translateY = floatY.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -15], // 15 birim yukarı
  });

  const translateX = floatX.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 10, -10], // Sağa git, sonra sola git
  });

  return (
    <Animated.View
      style={[
        styles.cardContainer,
        { transform: [{ translateY }, { translateX }] },
      ]}
    >
      <View style={styles.glassCard}>
        {/* HATA BURADAYDI: item objesi burada kullanılıyor */}
        <Text style={styles.ayetText}>"{item.text}"</Text>
        <Text style={styles.surahText}>— {item.surah}</Text>
      </View>
    </Animated.View>
  );
};

// 3. ADIM: Ana Uygulama (Veriyi karta gönderen yer)
export default function App() {
  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Arka Plan */}
      <LinearGradient
        colors={["#1e3c72", "#2a5298ff", "#0f1d36ff", "#000000"]}
        style={styles.background}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.headerTitle}>Huzur Ayetleri</Text>
        <Text style={styles.headerSubtitle}>
          Allah'a iman, Allah'a güven, Kalplere şifa...
        </Text>

        {/* item verisi buradan gönderiliyor */}
        {AYETLER.map((item, index) => (
          <FloatingCard key={item.id} item={item} />
        ))}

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
    paddingHorizontal: 10,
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
    marginBottom: 25,
    alignItems: "center",
  },
  glassCard: {
    width: width * 0.85,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    //backgroundColor: "rgba(255, 255, 255, 0.08)",
    //borderColor: "rgba(255, 255, 255, 0.15)",
    borderWidth: 1,
    //shadowColor: "#fff",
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
  },
  surahText: {
    fontSize: 14,
    color: "#aaccff",
    textAlign: "right",
    marginTop: 15,
    fontWeight: "bold",
  },
});
