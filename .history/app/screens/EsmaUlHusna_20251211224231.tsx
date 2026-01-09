import { Audio } from "expo-audio";
import React, { useEffect, useRef, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import EsmaItem from "../components/EsmaItem"; // item component ayrı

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
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
      }

      const { sound } = await Audio.Sound.createAsync({ uri: url });
      soundRef.current = sound;
      await sound.playAsync();
    } catch (e) {
      console.log("Ses çalınamadı:", e);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Esmaül Hüsna</Text>

      <FlatList
        data={names}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.number.toString()}
        renderItem={({ item }) => (
          <EsmaItem item={item} playAudio={playAudio} />
        )}
        contentContainerStyle={{ paddingHorizontal: 10 }}
      />
    </View>
  );
};

export default EsmaUlHusna;

const styles = StyleSheet.create({
  container: { paddingTop: 20 },
  header: {
    fontSize: 26,
    color: "white",
    fontWeight: "bold",
    marginBottom: 10,
    paddingLeft: 10,
  },
});
