import React, { useState } from "react";
import {
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

const { width } = Dimensions.get("window");

// Renk paleti (Döngüsel olarak değişecek renkler)
const COLORS = [
  "#2E86C1", // Mavi
  "#28B463", // Yeşil
  "#884EA0", // Mor
  "#D35400", // Turuncu
  "#17202A", // Koyu
];

const Quran = () => {
  const [count, setCount] = useState(0);
  const [colorIndex, setColorIndex] = useState(0);

  // Animasyon Değerleri
  const buttonScale = useSharedValue(1);
  const rippleScale = useSharedValue(1);
  const rippleOpacity = useSharedValue(0.5);

  const handlePress = () => {
    setCount((c) => c + 1);

    // Rengi değiştir
    setColorIndex((prev) => (prev + 1) % COLORS.length);

    // Buton Tıklama Efekti (Küçülüp Büyüme)
    buttonScale.value = withSequence(
      withTiming(0.9, { duration: 50 }),
      withSpring(1)
    );

    // Arkadaki Katmanların Dalgalanma Efekti
    rippleScale.value = 1;
    rippleOpacity.value = 0.5;

    rippleScale.value = withTiming(2.5, { duration: 600 });
    rippleOpacity.value = withTiming(0, { duration: 600 });
  };

  // Dinamik Stiller
  const buttonAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: buttonScale.value }],
      backgroundColor: COLORS[colorIndex],
    };
  });

  const rippleAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: rippleScale.value }],
      opacity: rippleOpacity.value,
      backgroundColor: COLORS[colorIndex],
    };
  });

  const backgroundStyle = useAnimatedStyle(() => {
    // Arka plan rengini bir önceki renkten yeni renge yumuşak geçiş yap
    // Not: Tam yumuşak geçiş için interpolateColor sharedValue ile kullanılmalı,
    // burada basitlik adına direkt atama yapıyoruz.
    return {
      backgroundColor: COLORS[colorIndex] + "20", // %20 Opaklık
    };
  });

  return (
    <Animated.View style={[styles.container, backgroundStyle]}>
      {/* Başlık */}
      <Text style={[styles.title, { color: COLORS[colorIndex] }]}>
        Zikirmatik
      </Text>

      <View style={styles.centerContainer}>
        {/* Arkadaki Animasyonlu Katman (Hareli Görünüm) */}
        <Animated.View
          style={[styles.circle, styles.ripple, rippleAnimatedStyle]}
        />
        <View
          style={[
            styles.circle,
            styles.staticRing,
            { borderColor: COLORS[colorIndex] },
          ]}
        />

        {/* Ana Buton */}
        <TouchableOpacity onPress={handlePress}>
          <Animated.View
            style={[styles.circle, styles.mainButton, buttonAnimatedStyle]}
          >
            <Text style={styles.countText}>{count}</Text>
            <Text style={styles.subText}>Zikir</Text>
          </Animated.View>
        </TouchableOpacity>
      </View>

      {/* Sıfırlama Butonu */}
      <TouchableOpacity
        onPress={() => {
          setCount(0);
          setColorIndex(0);
        }}
      >
        <Text style={[styles.resetText, { color: COLORS[colorIndex] }]}>
          Sayacı Sıfırla
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
};
export default Quran;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-around",
    alignItems: "center",
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    marginTop: 50,
  },
  centerContainer: {
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  circle: {
    width: width * 0.6,
    height: width * 0.6,
    borderRadius: (width * 0.6) / 2,
    justifyContent: "center",
    alignItems: "center",
  },
  mainButton: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
    zIndex: 2,
  },
  ripple: {
    position: "absolute",
    zIndex: 1,
  },
  staticRing: {
    position: "absolute",
    borderWidth: 2,
    opacity: 0.3,
    transform: [{ scale: 1.2 }],
    zIndex: 0,
  },
  countText: {
    fontSize: 60,
    color: "#FFF",
    fontWeight: "bold",
  },
  subText: {
    fontSize: 16,
    color: "#EEE",
    marginTop: -5,
  },
  resetText: {
    fontSize: 16,
    opacity: 0.7,
    marginBottom: 50,
  },
});
