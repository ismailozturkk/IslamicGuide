import React, { useEffect, useRef, useState } from "react";
import {
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const { width } = Dimensions.get("window");

// Renk Paleti
const PALETTE = [
  "#3498DB",
  "#E74C3C",
  "#F1C40F",
  "#9B59B6",
  "#2ECC71",
  "#34495E",
];

// AYARLAR
const BUTTON_SIZE = 80; // Ortadaki buton boyutu
const RING_COUNT = 5; // Kaç katman halka olacak
const RING_INCREMENT = 30; // Her halka bir öncekinden ne kadar büyük (piksel olarak çap artışı)

export default function ZikirWaveScreen() {
  const [count, setCount] = useState(0);

  // Renk dizisi (Buton + 5 Halka)
  const [layerColors, setLayerColors] = useState(
    Array(RING_COUNT + 1).fill(PALETTE[0])
  );
  const [nextColorIndex, setNextColorIndex] = useState(0);

  const timeouts = useRef([]);

  const handlePress = () => {
    setCount((c) => c + 1);

    const nextColorIdx = (nextColorIndex + 1) % PALETTE.length;
    const newColor = PALETTE[nextColorIdx];
    setNextColorIndex(nextColorIdx);

    // Eski zamanlayıcıları temizle
    timeouts.current.forEach(clearTimeout);
    timeouts.current = [];

    // Önce butonu, sonra içten dışa halkaları boya
    for (let i = 0; i <= RING_COUNT; i++) {
      const timeoutId = setTimeout(() => {
        setLayerColors((prev) => {
          const updated = [...prev];
          updated[i] = newColor;
          return updated;
        });
      }, i * 80); // Hız ayarı (daha akıcı olması için 80ms yaptım)
      timeouts.current.push(timeoutId);
    }
  };

  useEffect(() => {
    return () => timeouts.current.forEach(clearTimeout);
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Zikirmatik</Text>

      {/* waveContainer: Genişlik ekranın yarısı, Yükseklik 200px.
         overflow: 'visible' ÇOK ÖNEMLİ -> 200px'den büyük halkaların kesilmesini önler.
      */}
      <View style={styles.waveContainer}>
        {/* HALKALAR */}
        {Array.from({ length: RING_COUNT }).map((_, index) => {
          // index 0: En küçük halka (butonun hemen arkası)
          // index 4: En büyük halka

          // Büyük halkalar altta kalsın diye ters zIndex veriyoruz
          // En küçük halka (0) en üstte (zIndex 5), En büyük (4) en altta (zIndex 1)
          const zIndexValue = RING_COUNT - index;

          const size = BUTTON_SIZE + (index + 1) * RING_INCREMENT;
          const color = layerColors[index + 1];

          return (
            <View
              key={index}
              pointerEvents="none"
              style={[
                styles.ring,
                {
                  width: size,
                  height: size,
                  borderRadius: size / 2,
                  backgroundColor: color,
                  zIndex: zIndexValue, // Küçükler büyüklerin üstüne binsin
                },
              ]}
            />
          );
        })}

        {/* ORTA BUTON */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={handlePress}
          style={[styles.mainButton, { backgroundColor: layerColors[0] }]}
        >
          <Text style={styles.countText}>{count}</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        onPress={() => {
          setCount(0);
          setLayerColors(Array(RING_COUNT + 1).fill(PALETTE[0]));
        }}
      >
        <Text style={styles.resetText}>Sıfırla</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff", // Arka plan beyaz
    alignItems: "center",
    justifyContent: "space-around",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
  },
  waveContainer: {
    width: width * 0.5, // Ekran genişliğinin yarısı
    height: 200, // İstenilen yükseklik
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible", // <-- BU ÖNEMLİ: Halkanın kutudan taşmasına izin verir
  },
  ring: {
    position: "absolute",
    // borderWidth: 4, // <-- İŞTE ÇÖZÜM: Halkaları ayıran çizgi
    borderColor: "#fff", // <-- Çerçevenin rengi arka planla aynı olmalı (ayırmak için)
  },
  mainButton: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 100, // En üstte buton var
    borderWidth: 4,
    borderColor: "#fff",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  countText: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
  },
  resetText: {
    fontSize: 16,
    color: "#666",
  },
});
