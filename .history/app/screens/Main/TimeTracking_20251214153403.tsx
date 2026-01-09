import IconSymbol from "@/components/IconSymbol";
import React, { useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";

// --- 1. ALT BİLEŞEN: Tek bir butonun animasyon ve görüntüsünü yönetir ---
const TimeButton = ({ id, label, isSelected, onToggle, index }) => {
  // Her butonun kendi ölçek değeri (scale) var
  const scaleValue = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleValue, {
      toValue: 0.9, // Küçülme
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleValue, {
      toValue: 1, // Eski boyuta dönme
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();

    // İşlemi tetikle
    onToggle(id);
  };

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={{ flex: 1 }} // Alanı kaplaması için
    >
      <Animated.View
        style={[
          styles.touc,
          {
            borderColor: isSelected ? "#41ffc0c5" : "#ff5e5eff",
            transform: [{ scale: scaleValue }], // Animasyonu buraya bağlıyoruz
            borderTopLeftRadius: index === 0 ? 20 : 15,
            borderBottomLeftRadius: index === 0 ? 20 : 10,
            borderTopRightRadius: index === 4 ? 20 : 10,
            borderBottomRightRadius: index === 4 ? 20 : 10,
          },
        ]}
      >
        <IconSymbol
          family="Ionicons"
          name="radio-button-on"
          size={24}
          color={isSelected ? "#41ffc0c5" : "#ff5e5eff"}
        />
        <Text style={{ color: "white", fontSize: 12 }}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
};

// --- 2. ANA BİLEŞEN ---
const TimeTracking = () => {
  const [timeTrack, setTimeTrack] = useState([]);

  // Vakit listesi (Veri seti)
  const vakitler = [
    { id: 0, label: "Sabah" },
    { id: 1, label: "Öğle" },
    { id: 2, label: "İkindi" },
    { id: 3, label: "Akşam" },
    { id: 4, label: "Yatsı" },
  ];

  const toggleSayi = (number) => {
    setTimeTrack((prev) => {
      if (prev.includes(number)) {
        return prev.filter((item) => item !== number);
      } else {
        return [...prev, number];
      }
    });
  };

  return (
    <View>
      <View style={styles.container}>
        {/* Listeyi map ile dönüyoruz, kod tekrarı azalıyor */}
        {vakitler.map((vakit, index) => (
          <TimeButton
            key={vakit.id}
            id={vakit.id}
            label={vakit.label}
            isSelected={timeTrack.includes(vakit.id)}
            onToggle={toggleSayi}
            index={index}
          />
        ))}
      </View>
      {/* Test Amaçlı Yazı */}
    </View>
  );
};

export default TimeTracking;

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#1e293b",
    marginHorizontal: 15,
    paddingVertical: 5,
    paddingHorizontal: 5,
    borderRadius: 25,
    borderColor: "#334155",
    borderWidth: 1,
    gap: 5,
  },
  touc: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 5, // Dar ekranlarda sığması için biraz azalttım
    paddingVertical: 10,
    borderRadius: 5,
    backgroundColor: "#334155",
    borderWidth: 1,
    width: "100%", // Kapsayıcıya tam oturması için
  },
});
