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

const { width } = Dimensions.get("window");
const COLORS = ["#2E86C1", "#28B463", "#884EA0", "#D35400", "#dddf67ff"];

export default function DhikrScreen() {
  const [count, setCount] = useState(0);
  const [colorIndex, setColorIndex] = useState(0);

  // Animasyon Değerleri
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const rippleAnim = useRef(new Animated.Value(0)).current;

  const handlePress = () => {
    setCount((c) => c + 1);
    if (count >= 32) {
      setCount(0);
      setColorIndex(0);
    }

    setColorIndex((prev) => (prev + 1) % COLORS.length);

    // Buton "Tık" Animasyonu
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

  const CounterSlide = ({ index }) => {
    const [count, setCount] = useState(0);
    const [colorIndex, setColorIndex] = useState(0); // Renk mantığınız için

    // Animasyon Değerleri
    const rippleAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(1)).current;

    // Şu anki renk
    const currentColor = COLORS[index % COLORS.length];

    const handlePress = () => {
      // Sayaç artır
      setCount((prev) => prev + 1);

      // Ripple Animasyonu
      rippleAnim.setValue(0);
      Animated.timing(rippleAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();

      // Buton Scale Animasyonu (Bas-Çek efekti)
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 0.95,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
    };

    return (
      <View style={styles.slideContainer}>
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
                    outputRange: [1, 5.5],
                  }),
                },
              ],
            },
          ]}
        />

        <TouchableOpacity
          activeOpacity={0.9}
          onPress={handlePress}
          onLongPress={() => setCount(0)}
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
                shadowOpacity: 0.3,
                shadowRadius: 10,
                elevation: 50,
              },
            ]}
          >
            <Progress.Circle
              progress={(count % 33) / 33} // Örnek mantık
              borderWidth={0}
              thickness={3}
              color={currentColor}
              size={150}
              style={{ position: "absolute", zIndex: 1 }}
            />
            <Text style={styles.countText}>{count}</Text>
            <Text style={styles.subText}>Uzun Bas Sıfırla</Text>
          </Animated.View>
        </TouchableOpacity>
      </View>
    );
  };
  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: currentColor + "00",
        },
      ]}
    >
      {/* <Text style={[styles.title, { color: "#28B463" }]}>1</Text> */}
      <FlatList
        data={[1, 2, 3]} // 3 Adet eleman
        keyExtractor={(item, index) => index.toString()}
        horizontal // Yatay kaydırma
        pagingEnabled // *** İŞTE BU: Sayfa sayfa kaymasını sağlar ***
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast" // Daha hızlı "snap" olması için
        snapToInterval={200} // Android için bazen gereklidir
        snapToAlignment="center"
        contentContainerStyle={{
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
        }}
        renderItem={({ item, index }) => <CounterSlide index={index} />}
      />

      {/* <TouchableOpacity
        onPress={() => {
          setCount(0);
          setColorIndex(0);
        }}
      >
        <Text style={[styles.resetText, { color: "#28B463" }]}>Sıfırla</Text>
      </TouchableOpacity> */}
    </View>
  );
}

const styles = StyleSheet.create({
  slideContainer: {
    width: 200, // *** Her öğe ekran genişliğinde olmalı ***
    height: "100%", // Ekran yüksekliğini kapla
    justifyContent: "center",
    alignItems: "center",
  },
  container: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    //overflow: "hidden",
    borderRadius: 20,
  },
  title: {
    fontSize: 16,
    fontWeight: "bold",
  },
  centerContainer: {
    justifyContent: "center",
    alignItems: "center",
    width: 130, // Tıklama alanı için genişlik
    height: 130, // Tıklama alanı için yükseklik
  },
  circle: {
    width: 130,
    height: 130,
    borderRadius: 75,
    justifyContent: "center",
    alignItems: "center",
  },
  touchableArea: {
    // Butonun tıklama alanını garantiye almak için zIndex ekledik
    zIndex: 10,
    elevation: 10,
  },
  mainButton: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    // Android için elevation şarttır
    elevation: 10,
  },
  ripple: {
    position: "absolute",
    zIndex: 0, // En altta kalsın
  },
  countText: {
    fontSize: 64,
    color: "#FFF",
    fontWeight: "bold",
  },
  subText: {
    fontSize: 10,
    color: "#EEE",
  },
  resetText: {
    fontSize: 18,
    fontWeight: "600",
  },
});
