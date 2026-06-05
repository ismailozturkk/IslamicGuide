import IconSymbol from "@/components/IconSymbol";
import { useSettings } from "@/context/SettingsContext";
import { useTheme } from "@/hooks/useTheme";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useWorship } from "../../../../context/WorshipContext";
import methodsData from "../../../json/methodsData.json";

interface MethodData {
  id: number;
  name: string;
  params?: { Fajr?: number; Isha?: number };
}

const METHOD_DESC: Record<number, string> = {
  1: "Avrupa, Uzak Doğu",
  2: "ABD ve Kanada",
  3: "Afrika, Suriye, Lübnan, Malezya",
  4: "Arabistan Yarımadası",
  5: "Pakistan, Bangladeş, Hindistan",
  7: "İran ve Şii topluluklar",
  8: "Körfez bölgesi",
  9: "Kuveyt",
  10: "Katar",
  11: "Singapur",
  12: "Fransa",
  13: "Türkiye — Diyanet İşleri Başkanlığı",
  14: "Rusya",
  15: "Dünya geneli (Ay takvimine dayalı)",
};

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

const PrayerMethodSection = ({ sectionStyle }: { sectionStyle: any }) => {
  const theme = useTheme();
  const { settingsState: settings, updateSetting } = useSettings();
  const { worshipState, loadPrayerTimes } = useWorship();
  const [loading, setLoading] = useState(true);
  const [methods, setMethods] = useState<MethodData[]>([]);

  useEffect(() => {
    try {
      const dataArray: MethodData[] = Object.values(methodsData) as MethodData[];
      dataArray.sort((a, b) => a.id - b.id);
      setMethods(dataArray);
    } catch (error) {
      console.error("Yerel yöntemler yüklenemedi:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSelectMethod = async (id: number) => {
    await updateSetting("calculationMethod", id);
    await loadPrayerTimes(id);
  };

  const suggested = suggestMethodForLocation(worshipState.locationName);

  return (
    <View style={sectionStyle}>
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

      {(() => {
        const selected = methods.find((m) => m.id === settings.calculationMethod);
        return (
          <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: `${theme.success}12`, borderColor: `${theme.success}30`, borderWidth: 1, borderRadius: 10, padding: 10, marginBottom: 10, gap: 8 }}>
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
              <TouchableOpacity onPress={() => handleSelectMethod(suggested)}
                style={{ backgroundColor: theme.accent, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
                <Text allowFontScaling={false} style={{ color: "#fff", fontSize: 10, fontWeight: "700" }}>Konuma Göre</Text>
              </TouchableOpacity>
            )}
          </View>
        );
      })()}

      <Text allowFontScaling={false} style={{ color: theme.text.level5, fontSize: 10, marginBottom: 8, lineHeight: 15 }}>
        {`Türkiye'de iseniz "Diyanet İşleri" (13) önerilir.`}
      </Text>

      {loading ? (
        <ActivityIndicator color={theme.success} />
      ) : (
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={methods}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ paddingHorizontal: 10 }}
          renderItem={({ item }) => {
            const isSelected = settings.calculationMethod === item.id;
            const isSuggested = suggested === item.id;
            return (
              <TouchableOpacity
                style={[styles.card(theme), isSelected && styles.selectedCard(theme)]}
                onPress={() => handleSelectMethod(item.id)}
              >
                {isSuggested && !isSelected && (
                  <View style={{ backgroundColor: `${theme.accent}22`, borderRadius: 6, paddingHorizontal: 5, paddingVertical: 2, alignSelf: "flex-start", marginBottom: 4 }}>
                    <Text allowFontScaling={false} style={{ color: theme.accent, fontSize: 9, fontWeight: "700" }}>ÖNERİLEN</Text>
                  </View>
                )}
                <Text allowFontScaling={false} style={[{ color: theme.text.level1, fontSize: 13, fontWeight: "600" }, isSelected && { color: theme.success }]}>
                  {item.name}
                </Text>
                <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 10, marginTop: 3 }}>
                  {METHOD_DESC[item.id] ?? ""}
                </Text>
                <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 10, marginTop: 2, opacity: 0.7 }}>
                  İmsak {item.params?.Fajr}° · Yatsı {item.params?.Isha}°
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
};

export default PrayerMethodSection;

const styles = {
  card: (theme: any) => ({
    backgroundColor: theme.ui.level3,
    marginRight: 10,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: theme.ui.level4,
  }),
  selectedCard: (theme: any) => ({
    borderColor: theme.success,
    backgroundColor: theme.ui.level2,
    borderWidth: 2,
  }),
};
