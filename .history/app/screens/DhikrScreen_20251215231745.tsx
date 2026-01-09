import React, { useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as Progress from "react-native-progress";

const { width, height } = Dimensions.get("window");
const COLORS = ["#2E86C1", "#28B463", "#884EA0", "#D35400", "#dddf67ff"];

// --- Zikirmatik Sayfası Bileşeni ---
const DhikrPage = ({ index }) => {
  const [count, setCount] = useState(0);
  // Her sayfa kendi renk sırasını takip eder
  const [localColorIndex, setLocalColorIndex] = useState(index % COLORS.length);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const rippleAnim = useRef(new Animated.Value(0)).current;

  // Şu anki rengi belirle
  const currentColor = COLORS[localColorIndex % COLORS.length];

  const handlePress = () => {
    setCount((c) => c + 1);

    // Renk değiştirme mantığı (Her 33'te bir veya her tıkta, isteğine göre)
    // Örnek: Her tıkta renk değişsin istersen:
    setLocalColorIndex((prev) => prev + 1);

    // Eğer 33 olursa sıfırla (İsteğe bağlı)
    if (count >= 32) {
      setCount(0);
    }

    // 1. Buton Yaylanma Efekti
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();

    // 2. Ripple (Taşma) Efekti
    rippleAnim.setValue(0);
    Animated.timing(rippleAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  };

  return (
    <View style={styles.pageContainer}>
      {/* ARKAPLAN RIPPLE 
         Render sırası: Önce yazıldığı için en altta kalır.
      */}
      <View style={styles.rippleContainer}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.circle,
            {
              backgroundColor: currentColor,
              opacity: rippleAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.8, 0], // 0.8'den 0'a
              }),
              transform: [
                {
                  scale: rippleAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 40], // *** 40 KAT BÜYÜTÜYORUZ (Ekranı kaplasın diye) ***
                  }),
                },
              ],
            },
          ]}
        />
      </View>

      {/* BUTON ALANI */}
      <TouchableOpacity
        activeOpacity={1}
        onPress={handlePress}
        onLongPress={() => {
          setCount(0);
          setLocalColorIndex(index); // Rengi de sıfırla
        }}
        style={styles.touchableArea}
      >
        <Animated.View
          style={[
            styles.circle,
            styles.mainButton,
            {
              backgroundColor: "#0F172A",
              transform: [{ scale: scaleAnim }],
              shadowColor: currentColor,
              shadowOffset: { width: 0, height: 10 },
              shadowOpacity: 0.5,
              shadowRadius: 10,
              elevation: 20, // Android gölgesi
            },
          ]}
        >
          <Progress.Circle
            progress={(count % 33) / 33}
            borderWidth={0}
            thickness={4}
            color={currentColor}
            size={130}
            style={{ position: "absolute", zIndex: 1 }}
          />
          <Text style={styles.countText}>{count}</Text>
          <Text style={styles.subText}>Basılı Tut Sıfırla</Text>
        </Animated.View>
      </TouchableOpacity>
    </View>
  );
};

// --- Ana Uygulama ---
export default function DhikrScreen() {
  // 3 Tane Zikirmatik oluşturuyoruz
  const pages = [0, 1, 2];

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        pagingEnabled // Sayfa sayfa kaymasını sağlar
        showsHorizontalScrollIndicator={false}
        bounces={false} // iOS'ta kenar yaylanmasını kapatır (daha temiz durur)
        contentContainerStyle={styles.scrollContent}
      >
        {pages.map((item, index) => (
          <DhikrPage key={index} index={index} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#8d8d8dff", // Sayfa arka planı siyah
  },
  scrollContent: {
    // ScrollView içeriğinin taşmaya izin vermesi için önemli
    overflow: "visible",
  },
  pageContainer: {
    width: width, // Ekran genişliği kadar yer kapla
    height: height,
    justifyContent: "center",
    alignItems: "center",
    overflow: "visible", // *** KRİTİK: Çocuğun taşmasına izin ver ***
    backgroundColor: "transparent",
  },
  rippleContainer: {
    // Ripple'ın merkeze sabitlenmesi için
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    zIndex: -1, // Butonun arkasında kalsın
  },
  touchableArea: {
    zIndex: 10, // Tıklanabilir alan en üstte
  },
  circle: {
    width: 130,
    height: 130,
    borderRadius: 75,
    justifyContent: "center",
    alignItems: "center",
  },
  mainButton: {
    // Butonun kendisi
  },
  countText: {
    fontSize: 50,
    color: "#FFF",
    fontWeight: "bold",
  },
  subText: {
    fontSize: 10,
    color: "#BBB",
    position: "absolute",
    bottom: 25,
  },
});
