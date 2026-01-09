import { useAppConfig } from "@/context/AppProvider";
import React, { useRef } from "react";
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
            right: 10,
            borderRadius: 15,
            borderColor: "#00f7ffff",
            borderWidth: 1,
            paddingHorizontal: 3,
            backgroundColor: "#00f7ff40",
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
  const names = settings?.asmaulHusna?.names;

  return (
    <View style={styles.container}>
      <FlatList
        data={names}
        horizontal
        showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => <EsmaCard item={item} />}
        keyExtractor={(item) =>
          item.number ? item.number.toString() : Math.random().toString()
        }
        contentContainerStyle={{ paddingHorizontal: 15 }}
      />
      <Text>{names.hadith}</Text>
      <Text>{names.recitation_benefits}</Text>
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
