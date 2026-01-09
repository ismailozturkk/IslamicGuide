import { useAudioPlayer } from "expo-audio";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const EsmaItem = ({
  item,
  onPlay,
}: {
  item: any;
  onPlay: (url: string) => void;
}) => {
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
    onPlay(item.audio);
  };
  const audioSource = `https://islamicapi.com${item.url}`;
  const player = useAudioPlayer(audioSource);
  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity onPress={() => player.play()} style={styles.card}>
        <Text style={styles.arabic}>{item.arabic}</Text>
        <Text style={styles.name}>{item.transliteration}</Text>
        <Text style={styles.meaning}>{item.translation}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

const EsmaUlHusna = () => {
  const apiKey = "SQcUXZyiaFkjisbYNpLpvZBzf0UUg38tvrqSgWMJaG0plWn1";
  const [names, setNames] = useState([]);
  const soundRef = useRef(null);

  useEffect(() => {
    fetch(
      `https://islamicapi.com/api/v1/asma-ul-husna/?language=tr&api_key=${apiKey}`
    )
      .then((res) => res.json())
      .then((json) => setNames(json.data.names))
      .catch((err) => console.error(err));

    return () => {
      if (soundRef.current) soundRef.current.unloadAsync();
    };
  }, []);

  const playAudio = async (url) => {
    try {
      const audioSource = `https://islamicapi.com${url}`;
      const player = useAudioPlayer(audioSource);

      // 1. URL KONTROLÜ VE DÜZELTME
      // Eğer url null ise veya boşsa fonksiyondan çık
      if (!url) return;

      // Eğer url 'http' ile başlamıyorsa, başına domain ekle
      const fullUrl = url.startsWith("http")
        ? url
        : `https://islamicapi.com${url}`;

      console.log("Çalınacak URL:", fullUrl); // Konsoldan kontrol edin

      // 2. SESİ OYNATMA
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
      }

      const { sound } = await Audio.Sound.createAsync(
        { uri: fullUrl },
        { shouldPlay: true }
      );
      soundRef.current = sound;
      await sound.playAsync();
    } catch (e) {
      console.error("Ses çalma hatası:", e);
      alert("Ses dosyası yüklenirken bir hata oluştu.");
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <EsmaItem item={item} onPlay={playAudio} />
  );

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Esmaül Hüsna</Text>

      <FlatList
        data={names}
        horizontal
        showsHorizontalScrollIndicator={false}
        renderItem={renderItem}
        keyExtractor={(item) => item.number.toString()}
        contentContainerStyle={{ paddingHorizontal: 10 }}
      />
    </View>
  );
};

export default EsmaUlHusna;

const styles = StyleSheet.create({
  container: {
    paddingTop: 20,
  },
  header: {
    fontSize: 26,
    color: "white",
    fontWeight: "bold",
    marginBottom: 10,
    paddingLeft: 10,
  },
  card: {
    width: 180,
    backgroundColor: "#1f2937",
    marginRight: 12,
    padding: 15,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  arabic: {
    fontSize: 32,
    color: "#93ff8f",
    marginBottom: 6,
  },
  name: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
  },
  meaning: {
    color: "#d1d5db",
    fontSize: 14,
    textAlign: "center",
    marginTop: 4,
  },
});
