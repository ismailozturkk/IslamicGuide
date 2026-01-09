import React, { useEffect, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useAppConfig } from "../AppProvider";
interface MethodData {
  id: number;
  name: string;
  params?: {
    Fajr?: number;
    Isha?: number;
  };
}
interface PrayerMethodsProps {
  onSelectMethod?: (methodId: number) => void;
}
const SettingScreen = () => {
  const { settings, updateSetting } = useAppConfig();
  const [loading, setLoading] = useState(true);
  const [methods, setMethods] = useState<MethodData[]>([]);
  useEffect(() => {
    fetchMethods();
  }, []);

  const fetchMethods = async () => {
    try {
      const response = await fetch("https://api.aladhan.com/v1/methods");
      const json = await response.json();

      if (json.code === 200 && json.data) {
        // API verisi bir Obje olarak geliyor: { "Turkey": {id:13...}, "MWL": {id:3...} }
        // Bunu listede göstermek için Array'e çeviriyoruz.
        const methodsArray: MethodData[] = Object.values(json.data);

        // İsteğe bağlı: Türkiye'yi (ID: 13) en başa alabiliriz veya isme göre sıralayabiliriz
        methodsArray.sort((a, b) => a.id - b.id); // ID'ye göre sıralama

        setMethods(methodsArray);
      }
    } catch (error) {
      console.error("Yöntemler alınamadı:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        gap: 20,
        backgroundColor: "#0F172A",
      }}
    >
      <Text style={{ color: "white", fontSize: 32, fontWeight: "bold" }}>
        Ayarlar Ekranı
      </Text>

      <View style={{ width: "90%", gap: 10 }}>
        <Text style={{ color: "white" }}>Veri Ayarları</Text>

        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",

            paddingVertical: 10,
            gap: 10,
            width: "100%",
            backgroundColor: "#1E293B",
            borderRadius: 15,
            borderWidth: 1,
            borderColor: "#334155",
          }}
        >
          <Text style={{ color: "white", marginLeft: 20 }}>
            Ülke Saat Ayarları
          </Text>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={methods}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.card}
                onPress={() => {
                  console.log(`Seçilen Yöntem ID: ${item.id} (${item.name})`);
                }}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.methodName}>{item.name}</Text>
                  {item.id === 13 && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>Önerilen</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.methodParams}>
                  ID: {item.id} • İmsak: {item.params?.Fajr}° • Yatsı:{" "}
                  {item.params?.Isha}°
                </Text>
              </TouchableOpacity>
            )}
          />
        </View>
        <View
          style={{
            width: "100%",
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            paddingHorizontal: 20,
            paddingVertical: 15,
            backgroundColor: "#1E293B",
            borderRadius: 15,
            borderWidth: 1,
            borderColor: "#334155",
          }}
        ></View>
        <View
          style={{
            width: "100%",
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            paddingHorizontal: 20,
            paddingVertical: 15,
            backgroundColor: "#1E293B",
            borderRadius: 15,
            borderWidth: 1,
            borderColor: "#334155",
          }}
        ></View>
        <View
          style={{
            width: "100%",
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            paddingHorizontal: 20,
            paddingVertical: 15,
            backgroundColor: "#1E293B",
            borderRadius: 15,
            borderWidth: 1,
            borderColor: "#334155",
          }}
        ></View>
      </View>
    </View>
  );
};

export default SettingScreen;

const styles = StyleSheet.create({
  listContent: {
    //paddingHorizontal: 16,
    //paddingBottom: 20,
  },
  card: {
    backgroundColor: "#334155",
    marginRight: 10,
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: "#475569",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 5,
  },
  methodName: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
    flex: 1,
    marginRight: 10,
  },
  methodParams: {
    color: "#94a3b8", // Gri açıklama
    fontSize: 10,
  },
  badge: {
    backgroundColor: "#10b981",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "bold",
  },
});
