import { useAudioPlayer } from "expo-audio";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const API_KEY = "SQcUXZyiaFkjisbYNpLpvZBzf0UUg38tvrqSgWMJaG0plWn1";

const EsmaUlHusna = () => {
  const [names, setNames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [playingId, setPlayingId] = useState(null);

  const player = useAudioPlayer();

  useEffect(() => {
    fetch(
      `https://islamicapi.com/api/v1/asma-ul-husna/?language=tr&api_key=${API_KEY}`
    )
      .then((res) => res.json())
      .then((json) => {
        setNames(json.data.names);
        setLoading(false);
      })
      .catch((err) => {
        console.log("API Hatası:", err);
        setLoading(false);
      });
  }, []);

  const playAudio = (item) => {
    try {
      if (playingId === item.id) {
        player.pause();
        setPlayingId(null);
        return;
      }

      player.pause();
      player.load(item.audio);
      player.play();

      setPlayingId(item.id);
    } catch (err) {
      console.log("Ses Hatası:", err);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#00ff99" />
      </View>
    );
  }

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={[styles.card, playingId === item.id && styles.cardPlaying]}
      onPress={() => playAudio(item)}
    >
      <Text style={styles.arabic}>{item.arabic}</Text>
      <Text style={styles.name}>{item.name}</Text>
      <Text style={styles.meaning}>{item.meaning}</Text>

      <View style={{ marginTop: 10 }}>
        {playingId === item.id ? (
          <Text style={styles.playing}>▶ Oynatılıyor...</Text>
        ) : (
          <Text style={styles.tapToPlay}>▶ Dinlemek için dokun</Text>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, paddingTop: 20 }}>
      <Text style={styles.title}>Esmaül Hüsna</Text>

      <FlatList
        data={names}
        horizontal
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 10 }}
      />
    </View>
  );
};

export default EsmaUlHusna;

const styles = StyleSheet.create({
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "white",
    textAlign: "center",
    marginBottom: 20,
  },
  card: {
    width: 220,
    padding: 14,
    marginRight: 12,
    backgroundColor: "#1c1c1e",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#333",
  },
  cardPlaying: {
    borderColor: "#00ff99",
    shadowColor: "#00ff99",
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  arabic: {
    fontSize: 34,
    textAlign: "center",
    color: "#ffd369",
  },
  name: {
    fontSize: 20,
    textAlign: "center",
    color: "white",
    marginTop: 5,
  },
  meaning: {
    fontSize: 14,
    color: "#ccc",
    textAlign: "center",
    marginTop: 6,
  },
  tapToPlay: {
    fontSize: 12,
    color: "#777",
    textAlign: "center",
  },
  playing: {
    fontSize: 12,
    color: "#00ff99",
    textAlign: "center",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
