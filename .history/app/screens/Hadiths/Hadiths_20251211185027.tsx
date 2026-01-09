import React from "react";
import { StyleSheet, Text, View } from "react-native";
import dailyHadiths from "./json/dailyHadiths.json";

const Hadiths = () => {
  const now = new Date();

  const getDayOfYear = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const diff = now - start;
    const oneDay = 1000 * 60 * 60 * 24;
    return Math.floor(diff / oneDay);
  };

  // O güne ait hadis
  const hadith = dailyHadiths.find((item) => item.id === getDayOfYear());

  return (
    <View style={{ width: "100%", paddingHorizontal: 15 }}>
      <View
        style={{
          backgroundColor: "#1e293b",
          paddingVertical: 10,
          paddingHorizontal: 15,
          borderRadius: 20,
          gap: 10,
        }}
      >
        <Text style={styles.text}>{getDayOfYear()}. Günün Hadisi</Text>
        <View
          style={{
            position: "obsolute",
            right: 15,
            top: 10,
            bacgckgroundColor: "#334155",
            padding: 5,
            borderRadius: 10,
          }}
        >
          <Text style={styles.text}> {hadith?.kategori}</Text>
        </View>
        <Text style={styles.text}>Metin: {hadith?.hadis_metni}</Text>
        <Text style={styles.text}>Kaynak: {hadith?.kaynak}</Text>
        <Text style={styles.text}>Ravi: {hadith?.ravi}</Text>
      </View>
    </View>
  );
};

export default Hadiths;

const styles = StyleSheet.create({
  text: { color: "white" },
});
