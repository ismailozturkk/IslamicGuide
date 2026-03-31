import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSettings } from "../../context/SettingsContext";
import { useWorship } from "../../context/WorshipContext"; // Esmaul Husna ve namaz vakitlerini yüklemek için

import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import SwitchToggle from "@/components/SwitchToggle";
import * as MailComposer from "expo-mail-composer";
import { FlatList } from "react-native";
import methodsData from "../json/methodsData.json";

interface MethodData {
  id: number;
  name: string;
  params?: {
    Fajr?: number;
    Isha?: number;
  };
}

const languages = [
  { code: "tr", label: "Türkçe" },
  { code: "en", label: "English" },
];

const SettingScreen = () => {
  const { settingsState: settings, updateSetting } = useSettings();
  const { loadAsmaulHusna, loadPrayerTimes } = useWorship();

  const selectionHadiths = settings.selectionHadiths; // Bu zaten useSettings'ten geliyor

  const setSelectionHadiths = async () => {
    await updateSetting("selectionHadiths", !selectionHadiths);
  };

  const [loading, setLoading] = useState(true);
  const [methods, setMethods] = useState<MethodData[]>([]);

  useEffect(() => {
    const loadMethods = () => {
      try {
        const dataArray: MethodData[] = Object.values(methodsData);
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
    await loadPrayerTimes(id); // Yeni yöntemle namaz vakitlerini yeniden yükle
  };

  const handleLanguageSelect = async (code: string) => {
    await updateSetting("language", code);
    // Dil değiştiğinde Esmaul Husna'yı yeniden yükle
    loadAsmaulHusna(code);
  };

  const handleEmail = async () => {
    // 1. Cihazda mail gönderme özelliği var mı kontrol et
    const isAvailable = await MailComposer.isAvailableAsync();

    if (isAvailable) {
      // 2. Mail penceresini aç
      MailComposer.composeAsync({
        recipients: ["islamicguideapp@gmail.com"], // Kendi mail adresin
        subject: "Uygulama Geri Bildirimi [Hata/Öneri]", // Protokol Başlığı
        body: "Merhabalar, uygulamada şöyle bir durumla karşılaştım: \n\n", // Kullanıcıya kolaylık olsun diye başlangıç metni
      });
    } else {
      Alert.alert("Hata", "Cihazınızda mail uygulaması kurulu değil.");
    }
  };
  return (
    <View style={styles.container}>
      <RamadanPattern opacity={0.3} />
      <Text style={styles.title}>Ayarlar</Text>

      <View style={{ width: "90%", gap: 10, flex: 1 }}>
        {/* Dil Ayarı */}
        <View style={styles.sectionContainer}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 120,
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
            >
              <IconSymbol
                name="language"
                family="FontAwesome"
                size={18}
                color="#84b5ffff"
              />

              <Text style={styles.sectionTitle}>Dil Seçimi</Text>
            </View>

            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={languages}
              keyExtractor={(item) => item.code}
              renderItem={({ item }) => {
                const isSelected = settings.language === item.code;
                return (
                  <TouchableOpacity
                    style={[styles.card, isSelected && styles.selectedCard]} // styles.card ve styles.selectedCard kullanın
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
        </View>

        {/* Hesaplama Yöntemi */}
        <View style={styles.sectionContainer}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 5,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
              }}
            >
              <IconSymbol
                name="field-time"
                family="AntDesign"
                size={18}
                color="#84b5ffff"
              />

              <Text style={styles.sectionTitle}>Vakit Hesaplama Yöntemi</Text>
            </View>
            <Text style={styles.sectionTitle}>
              Seçili: {settings.calculationMethod}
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
                    <Text
                      style={[
                        styles.methodName,
                        isSelected && { color: "#10b981" },
                      ]}
                    >
                      {item.name}
                    </Text>
                    <Text style={styles.methodParams}>
                      İmsak: {item.params?.Fajr}° • Yatsı: {item.params?.Isha}°
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </View>

        {/* Hadis Ayarı */}
        <View style={[styles.sectionContainer, styles.rowContainer]}>
          <IconSymbol
            name="library-books"
            family="MaterialIcons"
            size={24}
            color="#84b5ffff"
          />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={{ color: "#ffffffff" }}>Hadis Ayarı</Text>
            <Text style={{ color: "#64748b" }}>
              Her gün 1 tane veya her girişte rastgele 1 tane
            </Text>
          </View>
          <SwitchToggle
            text="günlük"
            text1="Rast"
            onPress={setSelectionHadiths}
          />
        </View>

        {/* Bildirim, Tema ve Konum Ayarları */}
        <View style={styles.sectionContainer}>
          <TouchableOpacity
            onPress={handleEmail}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
            }}
          >
            <IconSymbol
              name="support-agent"
              family="MaterialIcons"
              size={24}
              color="#84b5ffff"
            />

            <Text style={{ color: "#64748b" }}>Bize ulaşın</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.sectionContainer}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
            }}
          >
            <IconSymbol
              name="theme-light-dark"
              family="MaterialCommunityIcons"
              size={24}
              color="#84b5ffff"
            />
            <Text style={{ color: "#64748b" }}>Tema Ayarı (Yakında)</Text>
          </View>
          <View
            style={{
              height: 50,
              width: 50,
              borderRadius: 10,
              justifyContent: "center",
              alignItems: "center",
              backgroundColor: "#334155",
              marginVertical: 15,
            }}
          />
        </View>
        <View style={styles.sectionContainer}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
            }}
          >
            <IconSymbol
              family="FontAwesome6"
              name="location-dot"
              size={24}
              color="#84b5ffff"
            />

            <Text style={{ color: "#64748b" }}>Konum Ayarları (Yakında)</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

export default SettingScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 20,
    backgroundColor: "#0F172A",
    paddingTop: 50,
  },
  title: {
    color: "white",
    fontSize: 32,
    fontWeight: "bold",
  },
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
  sectionTitle: {
    color: "#94a3b8",
    fontWeight: "600",
    marginBottom: 5,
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
  methodParams: {
    color: "#94a3b8",
    fontSize: 10,
  },
  rowContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
