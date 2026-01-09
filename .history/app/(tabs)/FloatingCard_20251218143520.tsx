import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  StyleSheet,
  Text,
  View,
} from "react-native";

const { width } = Dimensions.get("window");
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
const FloatingCard = ({ item, index }) => {
  // İki ayrı animasyon değeri: Biri Yükseklik (Y), Biri Yatay (X) için
  const floatY = useRef(new Animated.Value(0)).current;
  const floatX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // --- RASTGELELİK AYARLARI ---
    // Her kart için farklı hızlar belirliyoruz ki hepsi aynı anda hareket etmesin (Doğallık)

    // Y Ekseni (Yukarı-Aşağı) Süresi: 3-5 saniye arası
    const durationY = 3000 + Math.random() * 2000;
    // X Ekseni (Sağa-Sola) Süresi: 4-7 saniye arası (Y'den farklı olsun ki çapraz gitmesin)
    const durationX = 4000 + Math.random() * 3000;

    const delay = Math.random() * 1000; // Başlangıç gecikmesi

    // --- 1. DÖNGÜ: YUKARI - AŞAĞI ---
    const loopY = Animated.loop(
      Animated.sequence([
        Animated.timing(floatY, {
          toValue: 1,
          duration: durationY,
          easing: Easing.inOut(Easing.sin), // Sinüs dalgası (Yumuşak)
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

    // --- 2. DÖNGÜ: SAĞA - SOLA ---
    const loopX = Animated.loop(
      Animated.sequence([
        Animated.timing(floatX, {
          toValue: 1,
          duration: durationX, // Farklı süre!
          easing: Easing.inOut(Easing.ease), // Biraz daha farklı bir yumuşaklık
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

  // --- HAREKET ARALIKLARI (INTERPOLATION) ---

  // Y: 0 ile -15px arası gidip gelsin
  const translateY = floatY.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -15],
  });

  // X: -10px ile +10px arası gidip gelsin (Sağa sola salınım)
  const translateX = floatX.interpolate({
    inputRange: [0, 0.5, 1], // 3 nokta belirledik: Başlangıç, Orta, Son
    outputRange: [0, 10, -10], // Ortada sağa, sonra sola git
  });

  return (
    <Animated.View
      style={[
        styles.cardContainer,
        {
          // Hem Y hem X hareketini transform içine ekliyoruz
          transform: [{ translateY }, { translateX }],
        },
      ]}
    >
      <View style={styles.glassCard}>
        <Text style={styles.ayetText}>"{item.text}"</Text>
        <Text style={styles.surahText}>— {item.surah}</Text>
      </View>
    </Animated.View>
  );
};

// ... Styles (önceki kodun aynısı)
const styles = StyleSheet.create({
  cardContainer: {
    marginBottom: 20,
    alignItems: "center",
  },
  glassCard: {
    width: width * 0.9,
    padding: 25,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.08)", // Hafif daha şeffaf yaptım
    borderColor: "rgba(255, 255, 255, 0.15)",
    borderWidth: 1,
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
  },
  surahText: {
    fontSize: 14,
    color: "#aaccff",
    textAlign: "right",
    marginTop: 15,
    fontWeight: "bold",
  },
});

export default FloatingCard;
