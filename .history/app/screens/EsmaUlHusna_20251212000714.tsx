import { useAppConfig } from "@/context/AppProvider";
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
        <View
          style={{
            position: "absolute",
            top: 5,
            right: 5,
            borderRadius: 15,
            borderColor: "#41ffc0c5",
            borderWidth: 1,
            paddingHorizontal: 3,
            backgroundColor: "#41ffc034",
            paddingVertical: 0,
          }}
        >
          <Text style={styles.number}>{item.number}</Text>
        </View>
        <Text style={styles.arabic}>{item.name}</Text>

        <Text style={styles.name}>{item.transliteration}</Text>
        <Text style={styles.meaning}>{item.meaning}</Text>
      </Pressable>
    </Animated.View>
  );
};

const EsmaUlHusna = () => {
  const { settings } = useAppConfig();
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
      <FlatList
        data={settings.asmaulHusna}
        horizontal
        showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => <EsmaCard item={item} />}
        keyExtractor={(item) =>
          item.number ? item.number.toString() : Math.random().toString()
        }
        contentContainerStyle={{ paddingHorizontal: 15 }}
      />
    </View>
  );
};

export default EsmaUlHusna;

const styles = StyleSheet.create({
  container: {
    paddingBottom: 20,
    // Arka plan rengini ana sayfanızdan alacaktır.
  },
  header: {
    fontSize: 26,
    color: "white",
    fontWeight: "bold",
    paddingLeft: 10,
  },
  card: {
    height: 110,
    maxWidth: 250,
    backgroundColor: "#1E293B",
    marginRight: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#374151",
    justifyContent: "center",
    alignItems: "center",
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  arabic: {
    fontSize: 36,
    color: "#fbbf24",
    textAlign: "center",
  },
  name: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    textAlign: "center",
  },
  number: {
    color: "#41ffc0c5",
    fontSize: 12,
    fontWeight: "bold",
    textAlign: "center",
  },
  meaning: {
    color: "#d1d5db",
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
  },
});
