import { useTheme } from "@/hooks/useTheme";
import { ThemeType, Themes } from "@/theme/Theme";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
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
import { supabase } from "@/database/supabase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as MailComposer from "expo-mail-composer";
import { router } from "expo-router";
import { FlatList } from "react-native";
import Toast from "react-native-toast-message";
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
  const theme = useTheme();
  const styles = getStyles(theme);
  const { settingsState: settings, updateSetting } = useSettings();
  const { loadAsmaulHusna, loadPrayerTimes, refreshLocation } = useWorship();
  const [locationRefreshing, setLocationRefreshing] = useState(false);

  const selectionHadiths = settings.selectionHadiths; // Bu zaten useSettings'ten geliyor
  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error("Çıkış hatası:", error.message);
        // Supabase tarafında token geçersiz hatası dönerse yerelde silmeyi garantiye alıyoruz
        await supabase.auth.signOut({ scope: "local" }).catch(() => {});
      }
    } catch (e) {
      console.error("Logout error:", e);
    } finally {
      // AsyncStorage verisini manuel olarak temizleyerek cihazda kayıtlı kalmasını önlüyoruz
      await AsyncStorage.removeItem("sb-rocqhchktqbuiizlutum-auth-token").catch(
        () => {},
      );
      router.replace("/(auth)/LoginScreen");
    }
  };

  const setSelectionHadiths = async () => {
    await updateSetting("selectionHadiths", !selectionHadiths);
  };

  const [loading, setLoading] = useState(true);
  const [methods, setMethods] = useState<MethodData[]>([]);

  useEffect(() => {
    const loadMethods = () => {
      try {
        const dataArray: MethodData[] = Object.values(
          methodsData,
        ) as MethodData[];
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
    await updateSetting("language", code as "tr" | "ar" | "en");
    Toast.show({
      type: "success",
      text1: `${code.toUpperCase()} dilinde değiştirildi.`,
    });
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
      Toast.show({
        type: "error",
        text1: `Cihazınızda mail uygulaması kurulu değil.`,
      });
    }
  };
  return (
    <View style={styles.container}>
      <RamadanPattern opacity={0.3} />
      <Text allowFontScaling={false} style={styles.title}>
        Ayarlar
      </Text>

      <ScrollView
        style={{ width: "90%" }}
        contentContainerStyle={{ gap: 10, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Dil Ayarı */}
        <View style={styles.sectionContainer}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 100,
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
            >
              <IconSymbol
                name="language"
                family="FontAwesome"
                size={18}
                color={theme.accent}
              />

              <Text allowFontScaling={false} style={styles.sectionTitle}>
                Dil Seçimi
              </Text>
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
                      allowFontScaling={false}
                      style={[
                        styles.methodName,
                        isSelected && { color: theme.success },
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
                color={theme.accent}
              />

              <Text allowFontScaling={false} style={styles.sectionTitle}>
                Vakit Hesaplama Yöntemi
              </Text>
            </View>
            <Text allowFontScaling={false} style={styles.sectionTitle}>
              Seçili: {settings.calculationMethod}
            </Text>
          </View>

          {loading ? (
            <ActivityIndicator color={theme.success} />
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
                      allowFontScaling={false}
                      style={[
                        styles.methodName,
                        isSelected && { color: theme.success },
                      ]}
                    >
                      {item.name}
                    </Text>
                    <Text allowFontScaling={false} style={styles.methodParams}>
                      İmsak: {item.params?.Fajr}° • Yatsı: {item.params?.Isha}°
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </View>
        <View style={styles.sectionContainer}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              marginBottom: 14,
            }}
          >
            <IconSymbol
              name="theme-light-dark"
              family="MaterialCommunityIcons"
              size={20}
              color={theme.accent}
            />
            <Text
              allowFontScaling={false}
              style={{ color: theme.text.level1, fontWeight: "600" }}
            >
              Tema Ayarı
            </Text>
          </View>

          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={[
              {
                key: "blue" as ThemeType,
                label: "Mavi",
                swatches: ["#0F172A", "#1E293B", "#84B5FF"],
              },
              {
                key: "black" as ThemeType,
                label: "Gece",
                swatches: ["#000000", "#171717", "#EAB308"],
              },
              {
                key: "purple" as ThemeType,
                label: "Mistik",
                swatches: ["#0D0720", "#1E1250", "#A78BFA"],
              },
              {
                key: "green" as ThemeType,
                label: "Zümrüt",
                swatches: ["#022C22", "#064E3B", "#F59E0B"],
              },
              {
                key: "gold" as ThemeType,
                label: "Altın",
                swatches: ["#1A1200", "#3B2A00", "#F59E0B"],
              },
            ]}
            keyExtractor={(item) => item.key}
            contentContainerStyle={{ gap: 8, paddingRight: 4 }}
            renderItem={({ item: { key, label, swatches } }) => {
              const isSelected = settings.theme === key;
              return (
                <TouchableOpacity
                  onPress={() => updateSetting("theme", key)}
                  activeOpacity={0.75}
                  style={[
                    styles.themeCardStyle,
                    { width: 80 },
                    isSelected && {
                      borderColor: Themes[key].accent,
                      borderWidth: 2,
                    },
                  ]}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      borderRadius: 6,
                      overflow: "hidden",
                      marginBottom: 6,
                      height: 32,
                    }}
                  >
                    {swatches.map((color, i) => (
                      <View
                        key={i}
                        style={{ flex: 1, backgroundColor: color }}
                      />
                    ))}
                  </View>
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: isSelected ? Themes[key].accent : "#94a3b8",
                      fontSize: 10,
                      fontWeight: isSelected ? "700" : "400",
                      textAlign: "center",
                    }}
                  >
                    {label}
                  </Text>
                  {isSelected && (
                    <View
                      style={{
                        position: "absolute",
                        top: 4,
                        right: 4,
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: Themes[key].accent,
                      }}
                    />
                  )}
                </TouchableOpacity>
              );
            }}
          />
        </View>
        {/* Hadis Ayarı */}
        <View style={[styles.sectionContainer, styles.rowContainer]}>
          <IconSymbol
            name="library-books"
            family="MaterialIcons"
            size={24}
            color={theme.accent}
          />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text allowFontScaling={false} style={{ color: theme.text.level1 }}>
              Hadis Ayarı
            </Text>
            <Text allowFontScaling={false} style={{ color: theme.text.level3 }}>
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
              name="library-books"
              family="MaterialIcons"
              size={24}
              color={theme.accent}
            />

            <Text allowFontScaling={false} style={{ color: theme.text.level3 }}>
              Meal Kaynağını seçin ( çok yakında ...)
            </Text>
          </TouchableOpacity>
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
              name="multitrack-audio"
              family="MaterialIcons"
              size={24}
              color={theme.accent}
            />

            <Text allowFontScaling={false} style={{ color: theme.text.level3 }}>
              Kur'an-ı ses Kaynağını seçin ( çok yakında ...)
            </Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={styles.sectionContainer}
          onPress={async () => {
            if (locationRefreshing) return;
            setLocationRefreshing(true);
            const result = await refreshLocation(settings.calculationMethod);
            setLocationRefreshing(false);
            if (result.success) {
              Toast.show({
                type: "success",
                text1: "Konum Güncellendi ✓",
                text2: "Namaz vakitleri ve kıble yönü yenilendi.",
              });
            } else {
              Toast.show({
                type: "error",
                text1: "Konum Alınamadı",
                text2: result.error ?? "Bilinmeyen hata",
              });
            }
          }}
          activeOpacity={0.7}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
            >
              <IconSymbol
                family="FontAwesome6"
                name="location-dot"
                size={24}
                color={theme.accent}
              />
              <View>
                <Text
                  allowFontScaling={false}
                  style={{ color: theme.text.level1 }}
                >
                  Konumu Güncelle
                </Text>
                <Text
                  allowFontScaling={false}
                  style={{ color: theme.text.level3, fontSize: 12 }}
                >
                  Namaz, kıble ve cami verilerini yenile
                </Text>
              </View>
            </View>
            {locationRefreshing ? (
              <ActivityIndicator size="small" color={theme.accent} />
            ) : (
              <IconSymbol
                family="MaterialIcons"
                name="my-location"
                size={20}
                color="#64748b"
              />
            )}
          </View>
        </TouchableOpacity>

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
              color={theme.accent}
            />

            <Text allowFontScaling={false} style={{ color: theme.text.level3 }}>
              Bize ulaşın
            </Text>
          </TouchableOpacity>
        </View>
        {/* Çıkış Yap */}
        <View style={{ alignItems: "center" }}>
          <TouchableOpacity
            style={{
              width: "100%",
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              gap: 15,
              paddingVertical: 12,
              paddingHorizontal: 20,
              borderRadius: 20,
              backgroundColor: theme.ui.level2,
              borderWidth: 1,
              borderColor: theme.ui.level3 as any,
            }}
            onPress={handleLogout}
            activeOpacity={0.7}
          >
            <IconSymbol
              family="AntDesign"
              name="logout"
              size={24}
              color={`${theme.text.level4}`}
            />
            <Text
              allowFontScaling={false}
              style={{ color: theme.error, fontSize: 16, fontWeight: "bold" }}
            >
              Çıkış Yap
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

export default SettingScreen;

const getStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      gap: 20,
      backgroundColor: theme.ui.level1 as any,
      paddingTop: 50,
    },
    title: {
      color: theme.text.level1,
      fontSize: 32,
      fontWeight: "bold",
    },
    sectionContainer: {
      paddingVertical: 15,
      paddingHorizontal: 10,
      width: "100%",
      backgroundColor: theme.ui.level2 as any,
      borderRadius: 15,
      borderWidth: 1,
      borderColor: theme.ui.level3 as any,
      justifyContent: "center",
    },
    sectionTitle: {
      color: theme.text.level3,
      fontWeight: "600",
      marginBottom: 5,
    },
    listContent: {
      paddingHorizontal: 10,
    },
    card: {
      backgroundColor: theme.ui.level3 as any,
      marginRight: 10,
      borderRadius: 8,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderColor: theme.ui.level4 as any,
    },
    selectedCard: {
      borderColor: theme.success as any,
      backgroundColor: theme.ui.level2 as any,
      borderWidth: 2,
    },
    methodName: {
      color: theme.text.level1,
      fontSize: 13,
      fontWeight: "600",
    },
    methodParams: {
      color: theme.text.level3,
      fontSize: 10,
    },
    rowContainer: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    themeCardStyle: {
      flex: 1,
      backgroundColor: theme.ui.level1 as any,
      borderRadius: 12,
      padding: 10,
      borderWidth: 1,
      borderColor: theme.ui.level3 as any,
      position: "relative",
      overflow: "hidden",
    },
  });
