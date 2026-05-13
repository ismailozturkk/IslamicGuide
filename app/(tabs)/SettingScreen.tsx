import { useTheme } from "@/hooks/useTheme";
import { LanguageCode, RTL_LANGUAGES } from "@/language/i18n";
import { ThemeType, Themes } from "@/theme/Theme";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSettings } from "../../context/SettingsContext";
import { useWorship } from "../../context/WorshipContext";

import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import SwitchToggle from "@/components/SwitchToggle";
import { supabase } from "@/database/supabase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as MailComposer from "expo-mail-composer";
import { router } from "expo-router";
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

// Her yöntemin kullanıldığı bölge / kısa açıklama
const METHOD_DESC: Record<number, string> = {
  1:  "Avrupa, Uzak Doğu",
  2:  "ABD ve Kanada",
  3:  "Afrika, Suriye, Lübnan, Malezya",
  4:  "Arabistan Yarımadası",
  5:  "Pakistan, Bangladeş, Hindistan",
  7:  "İran ve Şii topluluklar",
  8:  "Körfez bölgesi",
  9:  "Kuveyt",
  10: "Katar",
  11: "Singapur",
  12: "Fransa",
  13: "Türkiye — Diyanet İşleri Başkanlığı",
  14: "Rusya",
  15: "Dünya geneli (Ay takvimine dayalı)",
};

// Konuma göre önerilen yöntem ID'si
const suggestMethodForLocation = (locationName: string | null | undefined): number | null => {
  if (!locationName) return null;
  const loc = locationName.toLowerCase();
  if (loc.includes(", tr") || loc.includes("turkey") || loc.includes("türkiye") ||
      loc.includes("istanbul") || loc.includes("ankara") || loc.includes("izmir") ||
      loc.includes("bursa") || loc.includes("antalya") || loc.includes("konya")) return 13;
  if (loc.includes("makkah") || loc.includes("mecca") || loc.includes("medina") ||
      loc.includes(", sa") || loc.includes("saudi")) return 4;
  if (loc.includes("karachi") || loc.includes(", pk") || loc.includes("pakistan") ||
      loc.includes(", bd") || loc.includes("bangladesh") || loc.includes(", in") ||
      loc.includes("india")) return 5;
  if (loc.includes(", us") || loc.includes(", ca") || loc.includes("united states") ||
      loc.includes("canada")) return 2;
  if (loc.includes(", eg") || loc.includes("egypt") || loc.includes("cairo")) return 3;
  if (loc.includes(", ir") || loc.includes("iran") || loc.includes("tehran")) return 7;
  if (loc.includes(", kw") || loc.includes("kuwait")) return 9;
  if (loc.includes(", sg") || loc.includes("singapore")) return 11;
  if (loc.includes(", fr") || loc.includes("france") || loc.includes("paris")) return 12;
  if (loc.includes(", ru") || loc.includes("russia") || loc.includes("moscow")) return 14;
  return null;
};

const LANGUAGES: { code: LanguageCode; label: string; nativeLabel: string; flag: string; rtl: boolean }[] = [
  { code: "tr", label: "Türkçe",    nativeLabel: "Türkçe",      flag: "🇹🇷", rtl: false },
  { code: "en", label: "English",   nativeLabel: "English",     flag: "🇬🇧", rtl: false },
  { code: "ar", label: "Arapça",    nativeLabel: "العربية",     flag: "🇸🇦", rtl: true  },
  { code: "id", label: "Endonezce", nativeLabel: "Bahasa Indonesia", flag: "🇮🇩", rtl: false },
  { code: "ur", label: "Urduca",    nativeLabel: "اردو",        flag: "🇵🇰", rtl: true  },
  { code: "bn", label: "Bengalce",  nativeLabel: "বাংলা",       flag: "🇧🇩", rtl: false },
  { code: "fa", label: "Farsça",    nativeLabel: "فارسی",       flag: "🇮🇷", rtl: true  },
  { code: "fr", label: "Fransızca", nativeLabel: "Français",    flag: "🇫🇷", rtl: false },
];

const SettingScreen = () => {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { settingsState: settings, updateSetting } = useSettings();
  const { worshipState, loadAsmaulHusna, loadPrayerTimes, refreshLocation } = useWorship();
  const [locationRefreshing, setLocationRefreshing] = useState(false);
  const [langModalVisible, setLangModalVisible] = useState(false);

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
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const FAQ = [
    {
      q: "Namaz vakitleri neden yanlış görünüyor?",
      a: "Konum iznini verdiğinizden emin olun ve Ayarlar → Konumu Güncelle butonuna basın. Vakitler konumunuza göre yeniden hesaplanacaktır.",
    },
    {
      q: "Hangi vakit hesaplama yöntemini seçmeliyim?",
      a: "Türkiye'deyseniz Diyanet İşleri Başkanlığı (13) önerilir. Yaşadığınız ülkeye göre ilgili yöntemi seçin; her kartın üzerinde hangi bölge için uygun olduğu yazıyor.",
    },
    {
      q: "Kıble yönü nasıl kullanılır?",
      a: "Telefonu yere paralel tutun. Pusulada altın Kabe simgesi kıble yönünü gösterir. Oku Kabe simgesine hizaladığınızda 'HİZALANDI' uyarısı çıkar. Metal nesnelerden uzak tutun.",
    },
    {
      q: "Favorilere nasıl ayet ekleyebilirim?",
      a: "Kuran ekranında herhangi bir ayetin yanındaki kalp ikonuna dokunun. Eklenen ayetler Profil → Favoriler bölümünden görüntülenebilir.",
    },
    {
      q: "Uygulama hangi veri kaynaklarını kullanıyor?",
      a: "Namaz vakitleri için Aladhan API, Kuran mealleri için alquran.cloud API, döviz/altın kurları için @fawazahmed0 currency-api kullanılmaktadır.",
    },
    {
      q: "Yapay zeka özelliği nasıl çalışır?",
      a: "İmam Robo, Google Gemini AI üzerinde çalışır. Sorularınızı İslami kaynaklara dayalı olarak yanıtlamaya çalışır. Verilen cevaplar bilgi amaçlıdır; fetva niteliği taşımaz.",
    },
    {
      q: "Uygulama verilerimi topluyor mu?",
      a: "Uygulama yalnızca namaz vakitlerini hesaplamak için konumunuzu kullanır. Topluluk duaları bölümünde paylaştığınız içerikler sunucuda saklanır. Kişisel verileriniz üçüncü taraflarla paylaşılmaz.",
    },
  ];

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

  const handleLanguageSelect = async (code: LanguageCode) => {
    await updateSetting("language", code);
    setLangModalVisible(false);
    const lang = LANGUAGES.find((l) => l.code === code);
    Toast.show({
      type: "success",
      text1: `${lang?.flag ?? ""} ${lang?.nativeLabel ?? code} dili seçildi.`,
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
        {/* ── Dil Ayarı ── */}
        <TouchableOpacity
          style={styles.sectionContainer}
          onPress={() => setLangModalVisible(true)}
          activeOpacity={0.75}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <IconSymbol name="language" family="FontAwesome" size={18} color={theme.accent} />
              <View>
                <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "600", fontSize: 14 }}>
                  Dil Seçimi
                </Text>
                <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 11, marginTop: 1 }}>
                  {LANGUAGES.find((l) => l.code === settings.language)?.flag}{" "}
                  {LANGUAGES.find((l) => l.code === settings.language)?.nativeLabel ?? "Türkçe"}
                </Text>
              </View>
            </View>
            <IconSymbol name="chevron-right" family="FontAwesome" size={14} color={theme.text.level4} />
          </View>
        </TouchableOpacity>

        {/* ── Dil Seçim Modalı ── */}
        <Modal
          visible={langModalVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setLangModalVisible(false)}
        >
          <Pressable style={styles.langOverlay} onPress={() => setLangModalVisible(false)}>
            <Pressable style={styles.langSheet} onPress={(e) => e.stopPropagation()}>
              {/* Handle */}
              <View style={styles.langHandle} />

              <Text allowFontScaling={false} style={styles.langSheetTitle}>Dil Seç</Text>
              <Text allowFontScaling={false} style={styles.langSheetSub}>Choose Language • اختر اللغة</Text>

              <FlatList
                data={LANGUAGES}
                keyExtractor={(item) => item.code}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingBottom: 16 }}
                renderItem={({ item }) => {
                  const isSelected = settings.language === item.code;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.langItem,
                        isSelected && { borderColor: theme.accent, backgroundColor: theme.accent + "14" },
                      ]}
                      onPress={() => handleLanguageSelect(item.code)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.langFlag}>{item.flag}</Text>
                      <View style={{ flex: 1 }}>
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.langNative,
                            item.rtl && { textAlign: "right" },
                            isSelected && { color: theme.accent },
                          ]}
                        >
                          {item.nativeLabel}
                        </Text>
                        <Text allowFontScaling={false} style={styles.langSub}>
                          {item.label}{item.rtl ? "  ↰ RTL" : ""}
                        </Text>
                      </View>
                      {isSelected && (
                        <View style={[styles.langCheck, { backgroundColor: theme.accent }]}>
                          <IconSymbol name="check" family="FontAwesome" size={10} color="#fff" />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            </Pressable>
          </Pressable>
        </Modal>

        {/* Hesaplama Yöntemi */}
        <View style={styles.sectionContainer}>
          {/* Başlık */}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <IconSymbol name="field-time" family="AntDesign" size={18} color={theme.accent} />
            <View style={{ flex: 1 }}>
              <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "600", fontSize: 14 }}>
                Vakit Hesaplama Yöntemi
              </Text>
              <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 11, marginTop: 1 }}>
                Namaz vakitlerinin hesaplanma açılarını belirler
              </Text>
            </View>
          </View>

          {/* Seçili yöntem özeti */}
          {(() => {
            const selected = methods.find(m => m.id === settings.calculationMethod);
            const suggested = suggestMethodForLocation(worshipState.locationName);
            return (
              <View style={{
                flexDirection: "row", alignItems: "center",
                backgroundColor: `${theme.success}12`, borderColor: `${theme.success}30`,
                borderWidth: 1, borderRadius: 10, padding: 10, marginBottom: 10, gap: 8,
              }}>
                <IconSymbol name="check-circle" family="Feather" size={14} color={theme.success} />
                <View style={{ flex: 1 }}>
                  <Text allowFontScaling={false} style={{ color: theme.success, fontWeight: "700", fontSize: 12 }}>
                    {selected?.name ?? `#${settings.calculationMethod}`}
                  </Text>
                  <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 11, marginTop: 1 }}>
                    {METHOD_DESC[settings.calculationMethod] ?? ""}
                  </Text>
                </View>
                {suggested !== null && suggested !== settings.calculationMethod && (
                  <TouchableOpacity
                    onPress={() => handleSelectMethod(suggested)}
                    style={{ backgroundColor: theme.accent, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}
                  >
                    <Text allowFontScaling={false} style={{ color: "#fff", fontSize: 10, fontWeight: "700" }}>
                      Konuma Göre
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })()}

          {/* Açıklama notu */}
          <Text allowFontScaling={false} style={{ color: theme.text.level5, fontSize: 10, marginBottom: 8, lineHeight: 15 }}>
            Hangi yöntemin doğru olduğunu bilmiyorsanız, yaşadığınız bölgeye göre seçim yapın.
            Türkiye'de iseniz "Diyanet İşleri" (13) önerilir.
          </Text>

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
                const isSuggested = suggestMethodForLocation(worshipState.locationName) === item.id;
                return (
                  <TouchableOpacity
                    style={[styles.card, isSelected && styles.selectedCard]}
                    onPress={() => handleSelectMethod(item.id)}
                  >
                    {isSuggested && !isSelected && (
                      <View style={{ backgroundColor: `${theme.accent}22`, borderRadius: 6, paddingHorizontal: 5, paddingVertical: 2, alignSelf: "flex-start", marginBottom: 4 }}>
                        <Text allowFontScaling={false} style={{ color: theme.accent, fontSize: 9, fontWeight: "700" }}>ÖNERİLEN</Text>
                      </View>
                    )}
                    <Text allowFontScaling={false} style={[styles.methodName, isSelected && { color: theme.success }]}>
                      {item.name}
                    </Text>
                    <Text allowFontScaling={false} style={[styles.methodParams, { marginTop: 3 }]}>
                      {METHOD_DESC[item.id] ?? ""}
                    </Text>
                    <Text allowFontScaling={false} style={[styles.methodParams, { marginTop: 2, opacity: 0.7 }]}>
                      İmsak {item.params?.Fajr}° · Yatsı {item.params?.Isha}°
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
        {/* ── Kaza Namaz Takibi ── */}
        <View style={styles.sectionContainer}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
              <IconSymbol name="mosque" family="FontAwesome6" size={18} color={theme.accent} />
              <View style={{ flex: 1 }}>
                <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "600", fontSize: 14 }}>
                  Kaza Namaz Takibi
                </Text>
                <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 11, marginTop: 1 }}>
                  Profil ekranında kaza sayısını göster
                </Text>
              </View>
            </View>
            <SwitchToggle
              value={settings.showKazaNamaz}
              onValueChange={(val: boolean) => updateSetting("showKazaNamaz", val)}
            />
          </View>

          {settings.showKazaNamaz && (
            <View style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: 14,
              paddingTop: 12,
              borderTopWidth: 1,
              borderTopColor: theme.ui.level3,
            }}>
              <View>
                <Text allowFontScaling={false} style={{ color: theme.text.level2, fontWeight: "600", fontSize: 13 }}>
                  Namaz Farz Yaşı
                </Text>
                <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 11, marginTop: 1 }}>
                  Hesabın başlayacağı yaş
                </Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <TouchableOpacity
                  onPress={() => settings.kazaFarzAge > 9 && updateSetting("kazaFarzAge", settings.kazaFarzAge - 1)}
                  style={{
                    width: 32, height: 32, borderRadius: 10,
                    backgroundColor: theme.ui.level3,
                    alignItems: "center", justifyContent: "center",
                    borderWidth: 1, borderColor: theme.ui.level4,
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={{ fontSize: 20, color: theme.text.level1, lineHeight: 24 }}>−</Text>
                </TouchableOpacity>
                <Text style={{ fontSize: 18, fontWeight: "800", color: theme.accent, minWidth: 32, textAlign: "center" }}>
                  {settings.kazaFarzAge}
                </Text>
                <TouchableOpacity
                  onPress={() => settings.kazaFarzAge < 20 && updateSetting("kazaFarzAge", settings.kazaFarzAge + 1)}
                  style={{
                    width: 32, height: 32, borderRadius: 10,
                    backgroundColor: theme.ui.level3,
                    alignItems: "center", justifyContent: "center",
                    borderWidth: 1, borderColor: theme.ui.level4,
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={{ fontSize: 20, color: theme.text.level1, lineHeight: 24 }}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* Ramazan Deseni */}
        <View style={styles.sectionContainer}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
              <IconSymbol name="sparkles" family="Ionicons" size={18} color={theme.accent} />
              <View style={{ flex: 1 }}>
                <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "600", fontSize: 14 }}>
                  Ramazan Deseni
                </Text>
                <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 11, marginTop: 1 }}>
                  Ekranlardaki arka plan süsleme deseni
                </Text>
              </View>
            </View>
            <SwitchToggle
              value={settings.showRamadanPattern}
              onValueChange={(val: boolean) => updateSetting("showRamadanPattern", val)}
            />
          </View>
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
                <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "600", fontSize: 14 }}>
                  Konumu Güncelle
                </Text>
                {worshipState.locationName ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 }}>
                    <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: theme.success }} />
                    <Text allowFontScaling={false} style={{ color: theme.success, fontSize: 12, fontWeight: "500" }}>
                      {worshipState.locationName}
                    </Text>
                  </View>
                ) : (
                  <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 12, marginTop: 2 }}>
                    Namaz, kıble ve cami verilerini yenile
                  </Text>
                )}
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

        <TouchableOpacity
          style={[styles.sectionContainer, { gap: 0 }]}
          onPress={handleEmail}
          activeOpacity={0.75}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
              <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: `${theme.accent}18`, alignItems: "center", justifyContent: "center" }}>
                <IconSymbol name="support-agent" family="MaterialIcons" size={22} color={theme.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "700", fontSize: 14 }}>
                  Bize Ulaşın
                </Text>
                <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 11, marginTop: 2 }}>
                  Hata bildirimi · öneri · geri bildirim
                </Text>
                <Text allowFontScaling={false} style={{ color: theme.accent, fontSize: 11, marginTop: 3, fontWeight: "500" }}>
                  islamicguideapp@gmail.com
                </Text>
              </View>
            </View>
            <IconSymbol name="chevron-right" family="FontAwesome" size={14} color={theme.text.level4} />
          </View>
        </TouchableOpacity>
        {/* ── SSS ── */}
        <View style={styles.sectionContainer}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <IconSymbol name="help-circle-outline" family="Ionicons" size={18} color={theme.accent} />
            <View style={{ flex: 1 }}>
              <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "600", fontSize: 14 }}>
                Sık Sorulan Sorular
              </Text>
              <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 11, marginTop: 1 }}>
                Merak ettiğiniz konuları buradan öğrenin
              </Text>
            </View>
          </View>

          {FAQ.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <TouchableOpacity
                key={idx}
                activeOpacity={0.8}
                onPress={() => setOpenFaq(isOpen ? null : idx)}
                style={[
                  {
                    borderRadius: 12,
                    borderWidth: 1,
                    marginBottom: idx < FAQ.length - 1 ? 8 : 0,
                    overflow: "hidden",
                    borderColor: isOpen ? `${theme.accent}44` : theme.ui.level3,
                    backgroundColor: isOpen ? `${theme.accent}08` : theme.ui.level3,
                  },
                ]}
              >
                {/* Soru satırı */}
                <View style={{ flexDirection: "row", alignItems: "center", padding: 12, gap: 10 }}>
                  <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: `${theme.accent}22`, alignItems: "center", justifyContent: "center" }}>
                    <Text allowFontScaling={false} style={{ color: theme.accent, fontSize: 10, fontWeight: "800" }}>?</Text>
                  </View>
                  <Text allowFontScaling={false} style={{ flex: 1, color: theme.text.level2, fontSize: 13, fontWeight: "600", lineHeight: 18 }}>
                    {item.q}
                  </Text>
                  <IconSymbol
                    family="Ionicons"
                    name={isOpen ? "chevron-up" : "chevron-down"}
                    size={14}
                    color={theme.text.level5}
                  />
                </View>
                {/* Cevap */}
                {isOpen && (
                  <View style={{ paddingHorizontal: 12, paddingBottom: 12, paddingTop: 2 }}>
                    <View style={{ height: 1, backgroundColor: `${theme.accent}22`, marginBottom: 10 }} />
                    <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 13, lineHeight: 20 }}>
                      {item.a}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── Hakkında / Telif Hakkı ── */}
        <View style={[styles.sectionContainer, { alignItems: "center", gap: 8 }]}>
          <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: `${theme.accent}18`, alignItems: "center", justifyContent: "center" }}>
            <IconSymbol name="star-crescent" family="MaterialCommunityIcons" size={26} color={theme.accent} />
          </View>
          <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "800", fontSize: 16, letterSpacing: 0.3 }}>
            Islamic Guide
          </Text>
          <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 12 }}>
            Sürüm 1.0.7
          </Text>
          <View style={{ height: 1, width: "80%", backgroundColor: theme.ui.level3 }} />
          <Text allowFontScaling={false} style={{ color: theme.text.level5, fontSize: 11, textAlign: "center", lineHeight: 17 }}>
            © 2025 Islamic Guide. Tüm haklar saklıdır.{"\n"}
            Bu uygulama yalnızca bilgi amaçlıdır; fetva niteliği taşımaz.
          </Text>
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

    /* ── Dil Seçim Modalı ── */
    langOverlay: {
      flex: 1,
      backgroundColor: "#00000088",
      justifyContent: "flex-end",
    },
    langSheet: {
      backgroundColor: theme.ui.level2 as any,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      paddingHorizontal: 20,
      paddingBottom: 40,
      maxHeight: "75%",
    },
    langHandle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.ui.level4 as any,
      alignSelf: "center",
      marginTop: 12,
      marginBottom: 20,
    },
    langSheetTitle: {
      color: theme.text.level1 as any,
      fontSize: 20,
      fontWeight: "800",
      marginBottom: 4,
    },
    langSheetSub: {
      color: theme.text.level4 as any,
      fontSize: 12,
      marginBottom: 20,
    },
    langItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.ui.level3 as any,
      backgroundColor: theme.ui.level3 as any,
    },
    langFlag: {
      fontSize: 28,
    },
    langNative: {
      color: theme.text.level1 as any,
      fontSize: 16,
      fontWeight: "700",
    },
    langSub: {
      color: theme.text.level4 as any,
      fontSize: 11,
      marginTop: 2,
    },
    langCheck: {
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: "center",
      justifyContent: "center",
    },
  });
