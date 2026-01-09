import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from "react-native";

const EsmaUlHusna = () => {
  const apiKey = "SQcUXZyiaFkjisbYNpLpvZBzf0UUg38tvrqSgWMJaG0plWn1";

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  // 📌 API’den veriyi sadece 1 kez çeker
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
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#10b981" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#0F172A" }}>
      <FlatList
        data={data}
        keyExtractor={(item) => item.number.toString()}
        contentContainerStyle={{ padding: 15 }}
        ListHeaderComponent={
          <Text style={styles.headerText}>Esmaül Hüsna</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.arabic}>{item.name}</Text>
            <Text style={styles.trans}>{item.transliteration}</Text>
            <Text style={styles.meaning}>{item.meaning}</Text>
          </View>
        )}
      />
    </View>
  );
};

export default EsmaUlHusna;

const styles = StyleSheet.create({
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
});
