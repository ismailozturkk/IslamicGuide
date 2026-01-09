import React, { useEffect, useRef, useState } from "react";
import {
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const { width } = Dimensions.get("window");

// Kullanılacak Renkler
const PALETTE = [
  "#3498DB", // Mavi
  "#E74C3C", // Kırmızı
  "#F1C40F", // Sarı
  "#9B59B6", // Mor
  "#2ECC71", // Yeşil
  "#34495E", // Koyu
];

// Sabitler
const BUTTON_SIZE = 70; // Ortadaki butonun çapı
const RING_SPACING = 20; // Halkalar arası mesafe (radius artışı)
const RING_COUNT = 10; // Arkadaki halka sayısı

export default function ZikirWaveScreen() {
  const [count, setCount] = useState(0);

  // Her bir halkanın o anki rengini tutan state dizisi
  // [ButtonRengi, Halka1, Halka2, Halka3, Halka4, Halka5]
  const [layerColors, setLayerColors] = useState(
    Array(RING_COUNT + 1).fill(PALETTE[0])
  );

  const [nextColorIndex, setNextColorIndex] = useState(0);
  const timeouts = useRef([]); // Hızlı basıldığında çakışmayı önlemek için

  const handlePress = () => {
    setCount((c) => c + 1);

    // Sıradaki rengi belirle
    const nextColorIdx = (nextColorIndex + 1) % PALETTE.length;
    const newColor = PALETTE[nextColorIdx];
    setNextColorIndex(nextColorIdx);

    // Önceki zamanlayıcıları temizle (seri basılırsa karışmasın)
    timeouts.current.forEach(clearTimeout);
    timeouts.current = [];

    // --- DOMİNO ETKİSİ ---
    // Döngü ile her bir halkaya gecikmeli renk ataması yapıyoruz
    for (let i = 0; i <= RING_COUNT; i++) {
      const timeoutId = setTimeout(() => {
        setLayerColors((prevColors) => {
          const newColors = [...prevColors];
          newColors[i] = newColor; // i. halkanın rengini değiştir
          return newColors;
        });
      }, i * 100); // Her halka arasında 100ms gecikme (0ms, 100ms, 200ms...)

      timeouts.current.push(timeoutId);
    }
  };

  // Component kapanırsa timerları temizle
  useEffect(() => {
    return () => timeouts.current.forEach(clearTimeout);
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>Zikirmatik</Text>

      {/* İstenilen Boyutlandırılmış Alan */}
      <View style={styles.waveContainer}>
        {/* ARKADAKİ HALKALAR (Döngü ile oluşturulur) */}
        {Array.from({ length: RING_COUNT }).map((_, index) => {
          // index 0 -> En içteki halka (Butonun hemen arkası)
          // index 4 -> En dıştaki halka

          // Halka mantığı: Butonun arkasında olacaklar.
          // index + 1 yaptık çünkü array'in 0. elemanı butonun kendisi.
          const color = layerColors[index + 1];

          // Boyut hesaplama: Buton boyutu + (sıra * boşluk * 2)
          const size = BUTTON_SIZE + (index + 1) * RING_SPACING * 2;

          return (
            <View
              key={index}
              pointerEvents="none" // Tıklamayı engelleme
              style={[
                styles.ring,
                {
                  width: size,
                  height: size,
                  borderRadius: size / 2,
                  backgroundColor: color,
                  opacity: 0.3 + index * 0.05, // Dışa doğru hafif opaklık değişimi
                  zIndex: -index, // İçteki üstte olsun
                },
              ]}
            />
          );
        })}

        {/* ORTA BUTTON */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handlePress}
          style={[
            styles.mainButton,
            { backgroundColor: layerColors[0] }, // Dizinin 0. elemanı buton rengidir
          ]}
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
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "space-around",
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#333",
    marginTop: 40,
  },
  // İstenilen özel boyutlar: Genişlik ekranın yarısı, Yükseklik 200
  waveContainer: {
    width: width * 0.5,
    height: 200,
    justifyContent: "center",
    alignItems: "center",
    // position: 'relative', // Halkaların ortalanması için
    // overflow: 'visible', // Halkalar 200px'den taşarsa görünsün diye (Gerekirse 'hidden' yapabilirsiniz)
  },
  ring: {
    position: "absolute", // Hepsi üst üste binsin
    justifyContent: "center",
    alignItems: "center",
  },
  mainButton: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
    zIndex: 10, // En üstte
    borderWidth: 2,
    borderColor: "#fff",
  },
  countText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "white",
  },
  resetText: {
    fontSize: 16,
    color: "#888",
    marginBottom: 40,
  },
});
