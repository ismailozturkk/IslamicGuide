import { Audio } from "expo-av";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const EsmaUlHusna = () => {
  const apiKey = "SQcUXZyiaFkjisbYNpLpvZBzf0UUg38tvrqSgWMJaG0plWn1";

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  const soundRef = useRef<Audio.Sound | null>(null);
  const [playingId, setPlayingId] = useState<number | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(
          `https://islamicapi.com/api/v1/asma-ul-husna/?language=tr&api_key=${apiKey}`
        );

        const json = await response.json();

        if (json?.data?.names) {
          setData(json.data.names);
        }
      } catch (error) {
        console.error("Esmaül Hüsna alınamadı:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync();
      }
    };
  }, []);

  // 🎧 Ses oynatma fonksiyonu
  const playAudio = async (item: any) => {
    try {
      if (playingId === item.number) {
        // Aynı ses çalıyorsa durdur
        await soundRef.current?.stopAsync();
        setPlayingId(null);
        return;
      }

      // Önce eski sesi temizle
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
      }

      const { sound } = await Audio.Sound.createAsync(
        { uri: item.audio },
        { shouldPlay: true }
      );

      soundRef.current = sound;
      setPlayingId(item.number);

      // Ses bitince durdurma
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setPlayingId(null);
        }
      });
    } catch (error) {
      console.error("Ses oynatılamadı:", error);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#10b981" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={data}
        horizontal
        nestedScrollEnabled
        keyExtractor={(item) => item.number.toString()}
        contentContainerStyle={{ padding: 15 }}
        ListHeaderComponent={
          <Text style={styles.headerText}>Esmaül Hüsna</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={{ flex: 1 }}>
              <Text style={styles.arabic}>{item.name}</Text>
              <Text style={styles.trans}>{item.transliteration}</Text>
              <Text style={styles.meaning}>{item.meaning}</Text>
            </View>

            {/* ▶️ Ses butonu */}
            <TouchableOpacity
              style={[
                styles.audioButton,
                playingId === item.number && { backgroundColor: "#10b98155" },
              ]}
              onPress={() => playAudio(item)}
            >
              <Text style={styles.audioIcon}>
                {playingId === item.number ? "⏸️" : "▶️"}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
};

export default EsmaUlHusna;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0F172A",
  },
  headerText: {
    fontSize: 28,
    fontWeight: "bold",
    color: "white",
    marginBottom: 20,
    textAlign: "center",
  },
  card: {
    backgroundColor: "#1E293B",
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#334155",
    flexDirection: "row",
    alignItems: "center",
  },
  arabic: {
    fontSize: 28,
    color: "#FBBF24",
    fontWeight: "bold",
    textAlign: "right",
  },
  trans: {
    fontSize: 16,
    color: "#38BDF8",
    marginTop: 5,
    fontWeight: "600",
  },
  meaning: {
    fontSize: 14,
    color: "#CBD5E1",
    marginTop: 2,
  },
  audioButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#475569",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
  },
  audioIcon: {
    fontSize: 22,
    color: "white",
  },
});
