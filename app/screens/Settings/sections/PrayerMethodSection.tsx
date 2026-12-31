import IconSymbol from "@/components/IconSymbol";
import {
  autoMethodFor,
  CALCULATION_METHOD_DESCRIPTIONS,
} from "@/constants/prayerMethod";
import { useSettings } from "@/context/SettingsContext";
import { useTheme } from "@/hooks/useTheme";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from "react-native";
import Modal from "react-native-modal";
import Toast from "react-native-toast-message";
import { useWorship } from "../../../../context/WorshipContext";
import methodsData from "../../../json/methodsData.json";

type MethodParamValue = number | string;

interface MethodData {
  id: number;
  name: string;
  params?: Record<string, MethodParamValue>;
}

const PARAM_LABELS: Record<string, string> = {
  Fajr: "İmsak",
  Isha: "Yatsı",
  Maghrib: "Akşam",
  Midnight: "Gece yarısı",
  shafaq: "Şafak",
};

const PARAM_ORDER = ["Fajr", "Isha", "Maghrib", "Midnight", "shafaq"];

const formatParamValue = (value: MethodParamValue) => {
  if (typeof value === "number") return `${value}°`;
  const normalized = value.replace(/\bmin\b/i, "dk");
  if (normalized.toLowerCase() === "jafari") return "Caferi";
  if (normalized.toLowerCase() === "general") return "genel";
  return normalized;
};

const formatMethodParams = (params?: Record<string, MethodParamValue>) => {
  if (!params) return null;
  const orderedKeys = [
    ...PARAM_ORDER.filter((key) => params[key] != null),
    ...Object.keys(params).filter((key) => !PARAM_ORDER.includes(key)),
  ];

  if (orderedKeys.length === 0) return null;

  return orderedKeys
    .map((key) => {
      const value = params[key];
      if (value == null) return null;
      const label = PARAM_LABELS[key] ?? key;
      return `${label} ${formatParamValue(value)}`;
    })
    .filter((item): item is string => item != null)
    .join(" · ");
};

const PrayerMethodSection = ({ sectionStyle }: { sectionStyle: any }) => {
  const theme = useTheme();
  const { settingsState: settings, updateSetting } = useSettings();
  const { worshipState, loadPrayerTimes } = useWorship();
  const [loading, setLoading] = useState(true);
  const [methods, setMethods] = useState<MethodData[]>([]);
  const [isModalVisible, setModalVisible] = useState(false);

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

  const isAuto = settings.calculationMethodAuto ?? true;
  // Otomatik modun konumdan türettiği yöntem (yoksa kayıtlı yönteme düşer)
  const autoResolvedId =
    autoMethodFor({
      countryCode: worshipState.countryCode,
      locationName: worshipState.locationName,
    }) ?? settings.calculationMethod;
  // Şu an etkin olan yöntem (otomatikse türetilen, manuelse seçilen)
  const activeMethodId = isAuto ? autoResolvedId : settings.calculationMethod;

  const notifyIfFailed = (ok: boolean) => {
    if (ok) return;
    Toast.show({
      type: "error",
      text1: "Vakitler yeniden hesaplanamadı",
      text2: "Yöntem kaydedildi; bağlantı gelince vakitleri yenileyin.",
    });
  };

  const handleSelectMethod = async (id: number) => {
    await updateSetting("calculationMethodAuto", false);
    await updateSetting("calculationMethod", id);
    // Aynı konumda yeni yöntemle anında yeniden hesapla (varsa son bilinen
    // konumu kullan, yoksa loadPrayerTimes GPS'e düşer).
    notifyIfFailed(await loadPrayerTimes(id, worshipState.lastKnownLocation));
    setModalVisible(false);
  };

  const handleSelectAuto = async () => {
    await updateSetting("calculationMethodAuto", true);
    // Konumdan türetilen yöntemle anında yeniden hesapla.
    notifyIfFailed(await loadPrayerTimes(autoResolvedId, worshipState.lastKnownLocation));
    setModalVisible(false);
  };

  const suggested = autoResolvedId;
  const selectedMethod = methods.find((m) => m.id === activeMethodId);

  return (
    <>
      <TouchableOpacity 
        activeOpacity={0.7} 
        onPress={() => setModalVisible(true)}
        style={[sectionStyle, { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14 }]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14, flex: 1 }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: `${theme.accent}15`, alignItems: "center", justifyContent: "center" }}>
            <IconSymbol name="earth" family="Ionicons" size={20} color={theme.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "700", fontSize: 14 }}>
              Vakit Hesaplama Yöntemi
            </Text>
            {loading ? (
              <ActivityIndicator size="small" color={theme.accent} style={{ alignSelf: 'flex-start', marginTop: 4 }} />
            ) : (
              <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 12, marginTop: 2 }} numberOfLines={1}>
                {isAuto
                  ? `Otomatik · ${selectedMethod?.name ?? "Konuma göre"}`
                  : (selectedMethod?.name ?? "Seçim Yapın")}
              </Text>
            )}
          </View>
        </View>
        <IconSymbol name="chevron-forward" family="Ionicons" size={20} color={theme.text.level4} />
      </TouchableOpacity>

      <Modal
        isVisible={isModalVisible}
        onBackdropPress={() => setModalVisible(false)}
        onBackButtonPress={() => setModalVisible(false)}
        style={{ margin: 0, justifyContent: "flex-end" }}
        backdropOpacity={0.6}
        animationInTiming={400}
        animationOutTiming={300}
        useNativeDriver
        hideModalContentWhileAnimating
      >
        <View style={{ backgroundColor: theme.ui.level1, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40, maxHeight: "85%" }}>
          <View style={{ width: 44, height: 5, backgroundColor: theme.ui.level4, borderRadius: 3, alignSelf: "center", marginBottom: 24 }} />
          
          <Text allowFontScaling={false} style={{ color: theme.text.level1, fontSize: 18, fontWeight: "800", marginBottom: 6 }}>
            Hesaplama Yöntemi Seçin
          </Text>
          <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 13, marginBottom: 20, lineHeight: 18 }}>
            Bulunduğunuz bölgeye en uygun namaz vakitleri hesaplama otoritesini seçebilirsiniz. Türkiye için Diyanet İşleri (13) önerilir.
          </Text>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 20 }}>
            {/* Otomatik (konuma göre) seçeneği */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleSelectAuto}
              style={{
                flexDirection: "row",
                alignItems: "center",
                padding: 16,
                borderRadius: 18,
                backgroundColor: isAuto ? `${theme.accent}12` : theme.ui.level2,
                borderWidth: 1.5,
                borderColor: isAuto ? theme.accent : theme.ui.level3,
              }}
            >
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: `${theme.accent}18`, alignItems: "center", justifyContent: "center", marginRight: 12 }}>
                <IconSymbol name="locate" family="Ionicons" size={20} color={theme.accent} />
              </View>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text allowFontScaling={false} style={{ color: isAuto ? theme.accent : theme.text.level1, fontSize: 14, fontWeight: "700", marginBottom: 4 }}>
                  Otomatik (Konuma Göre)
                </Text>
                <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 12, lineHeight: 16 }}>
                  {isAuto
                    ? `Konumunuza göre seçiliyor: ${methods.find((m) => m.id === autoResolvedId)?.name ?? "—"}`
                    : "Bulunduğunuz ülkeye uygun yöntemi otomatik seçer"}
                </Text>
              </View>
              <View style={{
                width: 24, height: 24, borderRadius: 12,
                borderWidth: 2, borderColor: isAuto ? theme.accent : theme.ui.level4,
                alignItems: "center", justifyContent: "center",
                backgroundColor: isAuto ? theme.accent : "transparent"
              }}>
                {isAuto && <IconSymbol name="checkmark" family="Ionicons" size={14} color="#fff" />}
              </View>
            </TouchableOpacity>

            <Text allowFontScaling={false} style={{ color: theme.text.level5, fontSize: 11, fontWeight: "800", letterSpacing: 0, marginTop: 4, marginLeft: 4 }}>
              VEYA MANUEL SEÇİN
            </Text>

            {methods.map((item) => {
              const isSelected = !isAuto && settings.calculationMethod === item.id;
              const isSuggested = suggested === item.id;
              const paramsText = formatMethodParams(item.params);
              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.7}
                  onPress={() => handleSelectMethod(item.id)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    padding: 16,
                    borderRadius: 18,
                    backgroundColor: isSelected ? `${theme.accent}12` : theme.ui.level2,
                    borderWidth: 1.5,
                    borderColor: isSelected ? theme.accent : theme.ui.level3,
                  }}
                >
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 }}>
                      <Text allowFontScaling={false} style={{ color: isSelected ? theme.accent : theme.text.level1, fontSize: 14, fontWeight: "700", flexShrink: 1 }}>
                        {item.name}
                      </Text>
                      {isSuggested && (
                        <View style={{ backgroundColor: theme.success, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                          <Text allowFontScaling={false} style={{ color: "#fff", fontSize: 9, fontWeight: "800", letterSpacing: 0 }}>ÖNERİLEN</Text>
                        </View>
                      )}
                    </View>
                    <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 12, lineHeight: 16 }}>
                      {CALCULATION_METHOD_DESCRIPTIONS[item.id] ?? ""}
                    </Text>
                    {paramsText && (
                      <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 11, marginTop: 6 }}>
                        {paramsText}
                      </Text>
                    )}
                  </View>
                  <View style={{
                    width: 24, height: 24, borderRadius: 12,
                    borderWidth: 2, borderColor: isSelected ? theme.accent : theme.ui.level4,
                    alignItems: "center", justifyContent: "center",
                    backgroundColor: isSelected ? theme.accent : "transparent"
                  }}>
                    {isSelected && <IconSymbol name="checkmark" family="Ionicons" size={14} color="#fff" />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
};

export default PrayerMethodSection;
