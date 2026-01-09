import React, { useEffect, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useAppConfig } from "../../context/AppProvider";

const languages = [
  { code: "tr", label: "Türkçe" },
  { code: "en", label: "English" },
];

const SettingScreen = () => {
  const { settings, updateSetting } = useAppConfig();
  const [loading, setLoading] = useState(true);

  const handleLanguageSelect = async (code: string) => {
    await updateSetting("language", code);
  };

  useEffect(() => {
    setLoading(false);
  }, []);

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
        {/* Dil Ayarı */}
        <View style={[styles.sectionContainer]}>
          <Text
            style={{ color: "#94a3b8", fontWeight: "600", marginBottom: 5 }}
          >
            Dil Seçimi
          </Text>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={languages}
            keyExtractor={(item) => item.code}
            renderItem={({ item }) => {
              const isSelected = settings.language === item.code;
              return (
                <TouchableOpacity
                  style={[styles.card, isSelected && styles.selectedCard]}
                  onPress={() => handleLanguageSelect(item.code)}
                >
                  <Text
                    style={[
                      styles.methodName,
                      isSelected && { color: "#10b981" },
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </View>

        {/* Burada diğer ayarlarınızı eklemeye devam edebilirsiniz */}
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
  card: {
    backgroundColor: "#334155",
    marginRight: 10,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#475569",
  },
  selectedCard: {
    borderColor: "#10b981",
    backgroundColor: "#1e293b",
    borderWidth: 2,
  },
  methodName: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
});
