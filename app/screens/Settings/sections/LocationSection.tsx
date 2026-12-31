import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import React, { useState } from "react";
import { ActivityIndicator, Alert, Linking, Text, TouchableOpacity, View } from "react-native";
import Toast from "react-native-toast-message";
import { useWorship } from "../../../../context/WorshipContext";

const LocationSection = ({ sectionStyle }: { sectionStyle: any }) => {
  const theme = useTheme();
  const { worshipState, refreshLocation } = useWorship();
  const [locationRefreshing, setLocationRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (locationRefreshing) return;
    setLocationRefreshing(true);
    const result = await refreshLocation();
    setLocationRefreshing(false);
    if (result.success) {
      Toast.show({ type: "success", text1: "Konum Güncellendi ✓", text2: "Namaz vakitleri ve kıble yönü yenilendi." });
    } else if (result.needsSettings) {
      Alert.alert("Konum İzni Gerekli", "Konum iznini uygulama ayarlarından açabilirsiniz.", [
        { text: "Vazgeç", style: "cancel" },
        { text: "Ayarları Aç", onPress: () => Linking.openSettings() },
      ]);
    } else {
      Toast.show({ type: "error", text1: "Konum Alınamadı", text2: result.error ?? "Bilinmeyen hata" });
    }
  };

  return (
    <TouchableOpacity style={sectionStyle} onPress={handleRefresh} activeOpacity={0.7}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <IconSymbol family="FontAwesome6" name="location-dot" size={24} color={theme.accent} />
          <View>
            <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "600", fontSize: 14 }}>Konumu Güncelle</Text>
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
          <IconSymbol family="MaterialIcons" name="my-location" size={20} color="#64748b" />
        )}
      </View>
    </TouchableOpacity>
  );
};

export default LocationSection;
