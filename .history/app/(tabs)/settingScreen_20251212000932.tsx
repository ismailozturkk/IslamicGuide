import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useAppConfig } from "../../context/AppProvider";

// 📌 Local JSON'dan metotları alıyoruz
import IconSymbol from "@/components/IconSymbol";
import SwitchToggle from "@/components/SwitchToggle";
import methodsData from "../json/methodsData.json";

interface MethodData {
  id: number;
  name: string;
  params?: {
    Fajr?: number;
    Isha?: number;
  };
}

const SettingScreen = () => {
  const { settings, updateSetting, selectionHadiths, setSelectionHadiths } =
    useAppConfig();
  const [loading, setLoading] = useState(true);
  const [methods, setMethods] = useState<MethodData[]>([]);

  useEffect(() => {
    // Local JSON'dan veriyi yükle
    const loadMethods = () => {
      try {
        const dataArray: MethodData[] = Object.values(methodsData);

        // ID'ye göre sırala
        dataArray.sort((a, b) => a.id - b.id);

        setMethods(dataArray);
      } catch (error) {
        console.error("Yerel yöntemler yüklenemedi:", error);
      } finally {
        setLoading(false);
      }
    };

    loadMethods();
  }, []);

  const handleSelectMethod = async (id: number) => {
    await updateSetting("calculationMethod", id);
  };
  const selectioHadiths = () => {
    setSelectionHadiths(!selectionHadiths);
  };

  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        gap: 20,
        backgroundColor: "#0F172A",
        paddingTop: 50,
      }}
    >
      <Text style={{ color: "white", fontSize: 32, fontWeight: "bold" }}>
        Ayarlar
      </Text>

      <View style={{ width: "90%", gap: 10, flex: 1 }}>
        <Text style={{ color: "#94a3b8", fontWeight: "600", marginLeft: 5 }}>
          VERİ AYARLARI
        </Text>

        <View style={[styles.sectionContainer, { paddingHorizontal: 0 }]}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginBottom: 10,
              marginHorizontal: 15,
            }}
          >
            <Text style={{ color: "white", fontWeight: "bold" }}>
              Hesaplama Yöntemi
            </Text>
            <Text style={{ color: "#10b981", fontSize: 12 }}>
              {settings.calculationMethod
                ? `Seçili ID: ${settings.calculationMethod}`
                : "Seçilmedi"}
            </Text>
          </View>

          {loading ? (
            <ActivityIndicator color="#10b981" />
          ) : (
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={methods}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => {
                const isSelected = settings.calculationMethod === item.id;

                return (
                  <TouchableOpacity
                    style={[styles.card, isSelected && styles.selectedCard]}
                    onPress={() => handleSelectMethod(item.id)}
                  >
                    <View style={styles.cardHeader}>
                      <Text
                        style={[
                          styles.methodName,
                          isSelected && { color: "#10b981" },
                        ]}
                        numberOfLines={1}
                      >
                        {item.name}
                      </Text>

                      {item.id === 13 && (
                        <View style={styles.badge}>
                          <Text style={styles.badgeText}>TR</Text>
                        </View>
                      )}
                    </View>

                    <Text style={styles.methodParams}>
                      İmsak: {item.params?.Fajr}° • Yatsı: {item.params?.Isha}°
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </View>

        <View style={styles.sectionContainer}>
          <Text style={{ color: "#64748b" }}>Bildirim Ayarları (Yakında)</Text>
        </View>
        <View style={styles.sectionContainer}>
          <Text style={{ color: "#64748b" }}>Tema Ayarı (Yakında)</Text>
        </View>

        <View style={styles.sectionContainer}>
          <Text style={{ color: "#64748b" }}>Konum Ayarları (Yakında)</Text>
        </View>
        <View
          style={[
            styles.sectionContainer,
            {
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            },
          ]}
        >
          <View>
            <IconSymbol
              name="library-books"
              family="MaterialIcons"
              size={24}
              color="#84b5ffff"
            />
          </View>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={{ color: "#ffffffff" }}>Hadis Ayarı</Text>
            <Text style={{ color: "#64748b" }}>
              Her gün 1 tane veya her girişte rastgele 1 tane
            </Text>
          </View>

          <SwitchToggle
            text="günlük"
            text1="rastgele"
            onPress={setSelectionHadiths}
          />
        </View>
        <View style={styles.sectionContainer}>
          <Text style={{ color: "#64748b" }}>Konum Ayarları (Yakında)</Text>
        </View>
      </View>
    </View>
  );
};

export default SettingScreen;

const styles = StyleSheet.create({
  sectionContainer: {
    paddingVertical: 15,
    paddingHorizontal: 10,
    width: "100%",
    backgroundColor: "#1E293B",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#334155",
    justifyContent: "center",
  },
  listContent: {
    paddingHorizontal: 10,
  },
  card: {
    backgroundColor: "#334155",
    marginRight: 10,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#475569",
    justifyContent: "space-between",
  },
  selectedCard: {
    borderColor: "#10b981",
    backgroundColor: "#1e293b",
    borderWidth: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 5,
  },
  methodName: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
    flex: 1,
    marginRight: 5,
  },
  methodParams: {
    color: "#94a3b8",
    fontSize: 10,
  },
  badge: {
    backgroundColor: "#10b981",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "bold",
  },
});
