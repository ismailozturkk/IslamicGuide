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
const COLORS = ["#2E86C1", "#dddf67ff", "#28B463", "#a761c5ff", "#D35400"];

export default function DhikrScreen() {
  const [count, setCount] = useState(0);
  const [colorIndex, setColorIndex] = useState(0);
  const [dhikrSelect, setDhikrSelect] = useState({
    id: 0,
    name: "Sübhanallah",
  });

  // Animasyon Değerleri
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const rippleAnim = useRef(new Animated.Value(0)).current;

  const handlePress = () => {
    setCount((c) => c + 1);
    if (dhikrSelect.name !== "La ilahe illallah" && count >= 32) {
      if (dhikrSelect.id === 0) {
        setDhikrSelect({ id: 1, name: "Elhamdülillah" });
      } else if (dhikrSelect.id === 1) {
        setDhikrSelect({ id: 2, name: "Allahu Ekber" });
      } else if (dhikrSelect.id === 2) {
        setDhikrSelect({ id: 3, name: "La ilahe illallah" });
      }
      setCount(0);
      setColorIndex(0);
    } else {
      if (count >= 100) {
        setDhikrSelect({ id: 0, name: "Sübhanallah" });
        setCount(0);
        setColorIndex(0);
      }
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
      <View style={{ height: 20, zIndex: 1 }}>
        <FlatList
          data={[
            { id: 0, name: "Sübhanallah" },
            { id: 1, name: "Elhamdülillah" },
            { id: 2, name: "Allahu Ekber" },
            { id: 3, name: "La ilahe illallah" },
          ]} // 3 Adet Zikirmatik
          keyExtractor={(item) => item.id.toString()}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            gap: 5,
            paddingHorizontal: 10,
          }}
          renderItem={({ item, index }) => (
            <TouchableOpacity
              activeOpacity={0.9}
              style={{
                backgroundColor: "#333e50ff",
                paddingVertical: 2,
                paddingHorizontal: 6,
                borderRadius: 10,
              }}
              onPress={() => {
                setDhikrSelect(item);
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  color: dhikrSelect.id === index ? currentColor : "white",
                }}
              >
                {item.name}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      <View style={styles.centerContainer}>
        {/* DÜZELTME BURADA: 
           pointerEvents="none" ekleyerek bu halkanın tıklamayı engellemesini önledik.
        */}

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
                elevation: 30,
              },
            ]}
          >
            <Progress.Circle
              progress={
                dhikrSelect.name === "La ilahe illallah"
                  ? count / 100
                  : count / 33
              }
              borderWidth={0}
              thickness={3}
              color={currentColor}
              size={150}
              style={{ position: "absolute", zIndex: 1 }}
            />
            <View style={{ flexDirection: "row", alignItems: "baseline" }}>
              <Text style={styles.countText}>{count}</Text>
              <Text style={styles.subText}>
                {dhikrSelect.id === 3 ? "/100" : "/33"}
              </Text>
            </View>
          </Animated.View>
        </TouchableOpacity>
      </View>
      <Text style={styles.subText}>Uzun Bas Sıfırla</Text>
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
