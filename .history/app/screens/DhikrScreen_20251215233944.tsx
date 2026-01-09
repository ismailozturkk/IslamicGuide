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

  return (
    <View style={styles.container}>
      {/* <Text style={[styles.title, { color: "#28B463" }]}>1</Text> */}

      <View
        style={{
          flexDirection: "row",
          justifyContent: "center",
          alignItems: "center",
          gap: 5,
        }}
      >
        <TouchableOpacity
          activeOpacity={0.9}
          style={{
            backgroundColor: "#1e293b",
            paddingVertical: 2,
            paddingHorizontal: 4,
            borderRadius: 10,
          }}
        >
          <Text style={{ fontSize: 12, color: "white" }}>Sübhanallah</Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.9}
          style={{ backgroundColor: "#1e293b" }}
        >
          <Text style={{ fontSize: 12, color: "white" }}>Elhamdülillah</Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.9}
          style={{ backgroundColor: "#1e293b" }}
        >
          <Text style={{ fontSize: 12, color: "white" }}>Allahu Ekber</Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.9}
          style={{ backgroundColor: "#1e293b" }}
        >
          <Text style={{ fontSize: 12, color: "white" }}>
            La ilahe illallah
          </Text>
        </TouchableOpacity>
      </View>
      <View style={styles.centerContainer}>
        {/* DÜZELTME BURADA: 
           pointerEvents="none" ekleyerek bu halkanın tıklamayı engellemesini önledik.
        */}
        <FlatList
          data={[
            "Sübhanallah",
            "Elhamdülillah",
            "Allahu Ekber",
            "La ilahe illallah",
          ]} // 3 Adet Zikirmatik
          keyExtractor={(item) => item.toString()}
          horizontal
          showsHorizontalScrollIndicator={false}
          // Taşmanın görünmesi için listeye de overflow izni veriyoruz

          contentContainerStyle={{ overflow: "visible", height: 20 }}
          renderItem={({ item, index }) => (
            <TouchableOpacity
              activeOpacity={0.9}
              style={{
                backgroundColor: "#1e293b",
                paddingVertical: 2,
                paddingHorizontal: 4,
                borderRadius: 10,
              }}
            >
              <Text style={{ fontSize: 12, color: "white" }}>{item}</Text>
            </TouchableOpacity>
          )}
        />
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

        {/* Buton Alanı */}
        <TouchableOpacity
          activeOpacity={0.9}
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
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.3,
                shadowRadius: 10,
                // Android için elevation şarttır
                elevation: 50,
              },
            ]}
          >
            <Progress.Circle
              progress={count / 33}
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
  container: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    //overflow: "hidden",
  },
  title: {
    fontSize: 16,
    fontWeight: "bold",
  },
  centerContainer: {
    flex: 1,
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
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
