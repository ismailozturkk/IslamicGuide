import { Audio } from "expo-av"; // DÜZELTME 1: Doğru kütüphane
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

// DÜZELTME 2: Kart yapısını ayrı bir bileşene ayırdık.
// Böylece her kartın kendi animasyon state'i (useRef) bağımsız çalışır.
const EsmaCard = ({ item, playAudio }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.94,
      useNativeDriver: true,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
    // Ses çalma fonksiyonunu tetikle
    if (item.audio) {
      playAudio(item.audio);
    }
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={styles.card}
      >
        <Text style={styles.arabic}>{item.arabic}</Text>
        <Text style={styles.name}>{item.transliteration}</Text>
        <Text style={styles.meaning}>{item.translation}</Text>
      </Pressable>
    </Animated.View>
  );
};

const EsmaUlHusna = () => {
  // GÜVENLİK UYARISI: Bu API Key'i bir .env dosyasına taşımanız önerilir.
  const apiKey = "SQcUXZyiaFkjisbYNpLpvZBzf0UUg38tvrqSgWMJaG0plWn1";
  const [names, setNames] = useState([]);
  const soundRef = useRef(null);

  useEffect(() => {
    fetch(
      `https://islamicapi.com/api/v1/asma-ul-husna/?language=tr&api_key=${apiKey}`
    )
      .then((res) => res.json())
      .then((json) => {
        if (json.data && json.data.names) {
          setNames(json.data.names);
        }
      })
      .catch((err) => console.error("Veri çekme hatası:", err));

    // Component unmount olduğunda sesi temizle
    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync();
      }
    };
  }, []);

  const playAudio = async (url) => {
    try {
      // Eğer daha önce bir ses varsa durdur ve hafızadan sil
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
      }

      const { sound } = await Audio.Sound.createAsync(
        { uri: url },
        { shouldPlay: true }
      );
      soundRef.current = sound;
      // createAsync içinde shouldPlay: true dediğimiz için playAsync()'e gerek kalmayabilir
      // ama garanti olsun diye bırakabiliriz.
      await sound.playAsync();
    } catch (e) {
      console.error("Ses çalınamadı:", e);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Esmaül Hüsna</Text>

      <FlatList
        data={names}
        horizontal
        showsHorizontalScrollIndicator={false}
        // renderItem artık sadece EsmaCard bileşenini çağırıyor
        renderItem={({ item }) => (
          <EsmaCard item={item} playAudio={playAudio} />
        )}
        keyExtractor={(item) =>
          item.number ? item.number.toString() : Math.random().toString()
        }
        contentContainerStyle={{ paddingHorizontal: 10 }}
      />
    </View>
  );
};

export default EsmaUlHusna;

const styles = StyleSheet.create({
  container: {
    paddingTop: 20,
    // Arka plan rengi olmadığı için metinler beyazsa görünmeyebilir,
    // test için geçici bir renk ekleyebilirsiniz veya ana layout'tan geliyordur.
  },
  header: {
    fontSize: 26,
    color: "white", // Eğer arka plan beyazsa bu yazı görünmez.
    fontWeight: "bold",
    marginBottom: 10,
    paddingLeft: 10,
  },
  card: {
    width: 180,
    height: 220, // Kartların yüksekliğini sabitlemek daha düzgün görünüm sağlar
    backgroundColor: "#1f2937",
    marginRight: 12,
    padding: 15,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    elevation: 5, // Android gölge
    shadowColor: "#000", // iOS gölge
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  arabic: {
    fontSize: 32,
    color: "#93ff8f",
    marginBottom: 10,
    textAlign: "center",
  },
  name: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 5,
  },
  meaning: {
    color: "#d1d5db",
    fontSize: 13, // Biraz küçülttüm sığması için
    textAlign: "center",
    lineHeight: 18,
  },
});
