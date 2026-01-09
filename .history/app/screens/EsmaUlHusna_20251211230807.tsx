import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

// Animasyonlu Kart Bileşeni
const EsmaCard = ({ item }) => {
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
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={styles.card}
      >
        <Text style={styles.        <Text style={styles.name}>{item.transliteration}</Text>
}>{item.number}</Text>
        <Text style={styles.arabic}>{item.name}</Text>
        <Text style={styles.name}>{item.transliteration}</Text>
        <Text style={styles.meaning}>{item.meaning}</Text>
      </Pressable>
    </Animated.View>
  );
};

const EsmaUlHusna = () => {
  const apiKey = "SQcUXZyiaFkjisbYNpLpvZBzf0UUg38tvrqSgWMJaG0plWn1";
  const [names, setNames] = useState([]);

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
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Esmaül Hüsna</Text>

      <FlatList
        data={names}
        horizontal
        showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => <EsmaCard item={item} />}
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
    // Arka plan rengini ana sayfanızdan alacaktır.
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
    height: 220,
    backgroundColor: "#1f2937",
    marginRight: 12,
    padding: 15,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  arabic: {
    fontSize: 48,
    color: "#fbbf24",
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
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
  },
});
