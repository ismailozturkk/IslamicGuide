import React, { useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as Progress from "react-native-progress";

const { width, height } = Dimensions.get("window");
const COLORS = ["#2E86C1", "#28B463", "#884EA0", "#D35400", "#dddf67ff"];

// --- TEK BİR ZİKİR MATİK SAYFASI (BİLEŞENİ) ---
const DhikrPage = ({ index }) => {
  const [count, setCount] = useState(0);
  const [colorIndex, setColorIndex] = useState(index % COLORS.length); // Her sayfa farklı renkle başlasın

  // Animasyon Değerleri
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const rippleAnim = useRef(new Animated.Value(0)).current;

  const handlePress = () => {
    setCount((c) => c + 1);
    if (count >= 32) {
      setCount(0);
      setColorIndex(0); // Sıfırlanınca başa dön
    } else {
      // Her 33'te değil, her tıkta renk değişsin istiyorsan burayı açabilirsin
      // Ama genelde zikirmatiklerde renk sabit kalır veya tur bitince değişir.
      // Senin kodundaki mantığı korudum:
      setColorIndex((prev) => (prev + 1) % COLORS.length);
    }

    // Buton "Tık" Animasyonu (Nefes alma efekti)
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 3,
        useNativeDriver: true,
      }),
    ]).start();

    // Dalga (Ripple) Animasyonu
    rippleAnim.setValue(0);
    Animated.timing(rippleAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  };

  const currentColor = COLORS[colorIndex];

  return (
    <View
      style={[styles.pageContainer, { backgroundColor: currentColor + "00" }]}
    >
      {/* Container background transparan yaptık ki ripple öne çıksın */}

      <View style={styles.centerContainer}>
        {/* --- 1. RIPPLE (HALKA - ARKADA) --- */}
        {/* Render Order: Önce bunu yazdığımız için butonun arkasında kalır. */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.circle,
            styles.ripple,
            {
              backgroundColor: currentColor,
              opacity: rippleAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.6, 0],
              }),
              transform: [
                {
                  scale: rippleAnim.interpolate({
                    inputRange: [0, 1],
                    // TAŞMA AYARI BURADA: 5.5 yerine 30 yaptık.
                    // Böylece butonun 30 katı büyüklüğe ulaşıp ekranı kaplıyor.
                    outputRange: [1, 30],
                  }),
                },
              ],
            },
          ]}
        />

        {/* --- 2. BUTON (ÖNDE) --- */}
        <TouchableOpacity
          activeOpacity={1}
          onPress={handlePress}
          onLongPress={() => {
            setCount(0);
            setColorIndex(0);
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
                // Gölge efektleri
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.5,
                shadowRadius: 10,
                elevation: 30, // Android için yüksek elevation
              },
            ]}
          >
            <Progress.Circle
              progress={count / 33}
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
    </View>
  );
};

// --- ANA EKRAN (FLATLIST) ---
export default function DhikrScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <FlatList
        data={[0, 1, 2]} // 3 Adet Zikirmatik
        keyExtractor={(item) => item.toString()}
        horizontal
        pagingEnabled // Sayfa sayfa kayma özelliği
        showsHorizontalScrollIndicator={false}
        // Taşmanın görünmesi için listeye de overflow izni veriyoruz
        contentContainerStyle={{ overflow: "visible" }}
        renderItem={({ item, index }) => <DhikrPage index={index} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Sayfa yapısı
  pageContainer: {
    width: width, // Tam ekran genişliği
    height: height, // Tam ekran yüksekliği
    justifyContent: "center",
    alignItems: "center",
    overflow: "visible", // *** KRİTİK: Taşmaya izin ver ***
  },
  centerContainer: {
    justifyContent: "center",
    alignItems: "center",
    width: 130,
    height: 130,
    // Burada overflow: visible varsayılandır, dokunmuyoruz.
  },
  circle: {
    width: 130,
    height: 130,
    borderRadius: 75,
    justifyContent: "center",
    alignItems: "center",
  },
  touchableArea: {
    zIndex: 10, // Buton her zaman en üstte
  },
  mainButton: {
    // Buton stilleri
  },
  ripple: {
    position: "absolute", // Bağımsız hareket etsin
    zIndex: -1, // Garanti olsun diye eksi index (Ama kod sırası zaten hallediyor)
  },
  countText: {
    fontSize: 50,
    color: "#FFF",
    fontWeight: "bold",
  },
  subText: {
    fontSize: 10,
    color: "#CCC",
    position: "absolute",
    bottom: 25,
  },
});
