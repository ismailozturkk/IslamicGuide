import { Audio } from "expo-audio";
import React, { useEffect, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const EsmaUlHusna = () => {
  const [data, setData] = useState([]);
  const [sound, setSound] = useState(null);

  const apiKey = "SQcUXZyiaFkjisbYNpLpvZBzf0UUg38tvrqSgWMJaG0plWn1";

  // 🔹 API'den 99 ismi çek
  useEffect(() => {
    fetch(
      `https://islamicapi.com/api/v1/asma-ul-husna/?language=tr&api_key=${apiKey}`
    )
      .then((res) => res.json())
      .then((json) => setData(json.data.names))
      .catch((err) => console.error("API Hatası:", err));
  }, []);

  // 🔹 Ses oynatma
  const playAudio = async (audioUrl) => {
    try {
      // Önceki sesi temizle
      if (sound) {
        await sound.unloadAsync();
      }

      const { sound: newSound } = await Audio.Sound.createAsync({
        uri: audioUrl,
      });

      setSound(newSound);
      await newSound.playAsync();
    } catch (err) {
      console.error("Ses Hatası:", err);
    }
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity style={styles.card} onPress={() => playAudio(item.audio)}>
      <Text style={styles.arabic}>{item.name_ar}</Text>
      <Text style={styles.title}>{item.name}</Text>
      <Text style={styles.meaning}>{item.meaning}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, paddingTop: 20 }}>
      <Text style={styles.header}>Esmaül Hüsna</Text>

      <FlatList
        data={data}
        horizontal
        showsHorizontalScrollIndicator={false}
        renderItem={renderItem}
        keyExtractor={(_, index) => index.toString()}
        contentContainerStyle={{ paddingHorizontal: 10 }}
      />
    </View>
  );
};

export default EsmaUlHusna;

const styles = StyleSheet.create({
  header: {
    fontSize: 24,
    fontWeight: "bold",
    color: "white",
    marginLeft: 10,
    marginBottom: 10,
  },
  card: {
    width: 180,
    padding: 15,
    backgroundColor: "#1f1f1f",
    marginRight: 15,
    borderRadius: 12,
    justifyContent: "center",
  },
  arabic: {
    fontSize: 26,
    color: "#6aff6a",
    textAlign: "right",
    marginBottom: 10,
  },
  title: {
    fontSize: 19,
    color: "white",
    fontWeight: "bold",
  },
  meaning: {
    fontSize: 14,
    color: "#aaaaaa",
    marginTop: 4,
  },
});
