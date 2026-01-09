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

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const COLORS = ["#3498db", "#e74c3c", "#2ecc71"];

const CounterSlide = ({ index }) => {
  const [count, setCount] = useState(0);

  // Animasyon Değerleri
  const rippleAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const currentColor = COLORS[index % COLORS.length];

  const handlePress = () => {
    setCount((prev) => prev + 1);

    rippleAnim.setValue(0);
    Animated.timing(rippleAnim, {
      toValue: 1,
      duration: 600, // Süreyi biraz uzattım, daha akıcı görünsün
      useNativeDriver: true,
    }).start();

    // Buton Tıklama Efekti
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
    // overflow: 'visible' ÖNEMLİ: Taşan kısımların görünmesini sağlar
    <View style={styles.slideContainer}>
      {/* --- 1. RIPPLE (HALKA) --- */}
      {/* Kodda ÖNCE yazdığımız için altta kalır. zIndex: -1 gerekmez. */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.circle,
          {
            position: "absolute", // Merkeze sabitlemek için
            backgroundColor: currentColor,
            opacity: rippleAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.8, 0], // 0.8'den şeffafa
            }),
            transform: [
              {
                scale: rippleAnim.interpolate({
                  inputRange: [0, 1],
                  // BURASI ÖNEMLİ: Ekrandan taşması için 30 kat büyütüyoruz
                  outputRange: [1, 30],
                }),
              },
            ],
          },
        ]}
      />

      {/* --- 2. BUTON --- */}
      {/* Kodda SONRA yazdığımız için halkanın üstünde durur. */}
      <TouchableOpacity
        activeOpacity={1}
        onPress={handlePress}
        onLongPress={() => setCount(0)}
        style={styles.touchableArea}
      >
        <Animated.View
          style={[
            styles.circle,
            {
              backgroundColor: "#0F172A",
              transform: [{ scale: scaleAnim }],
              // Butonun gölgesi (İsteğe bağlı)
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 10 },
              shadowOpacity: 0.5,
              shadowRadius: 10,
              elevation: 10,
            },
          ]}
        >
          <Progress.Circle
            progress={(count % 33) / 33}
            borderWidth={0}
            thickness={3}
            color={currentColor}
            size={150}
            style={{ position: "absolute" }}
          />
          <Text style={styles.countText}>{count}</Text>
          <Text style={styles.subText}>Uzun Bas Sıfırla</Text>
        </Animated.View>
      </TouchableOpacity>
    </View>
  );
};

export default function App() {
  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <FlatList
        data={[1, 2, 3]}
        keyExtractor={(item, index) => index.toString()}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        // FlatList'in de taşmaya izin vermesi lazım
        contentContainerStyle={{ overflow: "visible" }}
        renderItem={({ item, index }) => <CounterSlide index={index} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  slideContainer: {
    width: SCREEN_WIDTH,
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    overflow: "visible", // *** KRİTİK NOKTA ***
  },
  touchableArea: {
    justifyContent: "center",
    alignItems: "center",
    // zIndex ekleyerek butonu garanti üste alabiliriz
    zIndex: 10,
  },
  circle: {
    width: 150,
    height: 150,
    borderRadius: 75, // Tam daire
    justifyContent: "center",
    alignItems: "center",
  },
  countText: {
    color: "white",
    fontSize: 40,
    fontWeight: "bold",
  },
  subText: {
    color: "#aaa",
    fontSize: 10,
    position: "absolute",
    bottom: 30,
  },
});
