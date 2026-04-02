import { useTheme } from "@/hooks/useTheme";
import { useSettings } from "@/context/SettingsContext";
import IconSymbol from "@/components/IconSymbol";
import React, { useEffect, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import dailyHadiths from "./json/dailyHadiths.json";

const Hadiths = () => {
  const theme = useTheme();
  const { settingsState: settings } = useSettings();
  const selectionHadiths = settings.selectionHadiths;

  const getDayOfYear = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const diff = now.getTime() - start.getTime();
    const oneDay = 1000 * 60 * 60 * 24;
    return Math.floor(diff / oneDay);
  };

  const dayOfYear = getDayOfYear();
  const [currentId, setCurrentId] = useState(dayOfYear);

  useEffect(() => {
    if (selectionHadiths) {
      setCurrentId(dayOfYear);
    } else {
      setCurrentId(Math.floor(Math.random() * dailyHadiths.length) + 1);
    }
  }, [selectionHadiths]);

  const hadith = dailyHadiths.find((item) => item.id === currentId) || dailyHadiths[0];

  return (
    <View style={{ width: "100%", paddingHorizontal: 15 }}>
      <View
        style={{
          backgroundColor: theme.ui.level2,
          paddingVertical: 10,
          paddingHorizontal: 15,
          borderRadius: 20,
          gap: 10,
          borderWidth: 1,
          borderColor: theme.ui.level4,
          elevation: 5,
        }}
      >
        {/* Hadis Numarası + Başlık */}
        <View style={{ flexDirection: "row", justifyContent: "flex-start", alignItems: "flex-end" }}>
          <Text allowFontScaling={false} style={{ color: theme.brand.gold, fontWeight: "bold", fontSize: 36 }}>
            {hadith?.id}
          </Text>
          <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "700", paddingBottom: 5, fontSize: 16 }}>
            {selectionHadiths ? ". Günün Hadisi" : " . Hadis"}
          </Text>
        </View>

        {/* Kategori Rozeti */}
        <View
          style={{
            position: "absolute",
            right: 10,
            top: 10,
            backgroundColor: `${theme.brand.cyan}26`,
            paddingHorizontal: 5,
            borderRadius: 20,
            borderColor: theme.brand.cyan,
            borderWidth: 1,
            elevation: 20,
          }}
        >
          <Text allowFontScaling={false} style={{ color: theme.brand.cyan, fontWeight: "bold", fontSize: 12 }}>
            {hadith?.category}
          </Text>
        </View>

        {/* Hadis Metni */}
        <Text allowFontScaling={false} style={{ color: theme.brand.emerald, fontWeight: "bold", fontSize: 14 }}>
          "{hadith?.hadith_text}"
        </Text>

        {/* Kaynak / Rivayet */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginVertical: 5 }}>
          <View style={{ width: 10, backgroundColor: theme.success, height: 2 }} />
          <View
            style={{
              flex: 1,
              backgroundColor: `${theme.secondaryAccent}26`,
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderRadius: 10,
            }}
          >
            <Text allowFontScaling={false} style={{ position: "absolute", top: -7, left: 10, color: theme.accent, fontSize: 10 }}>
              Kaynak
            </Text>
            <Text allowFontScaling={false} style={{ color: theme.text.level1, fontSize: 12, fontWeight: "500" }}>
              {hadith?.source}
            </Text>
          </View>
          <View style={{ width: 10, backgroundColor: theme.success, height: 2 }} />
          <View
            style={{
              flex: 1,
              backgroundColor: `${theme.brand.purple}26`,
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderRadius: 10,
            }}
          >
            <Text allowFontScaling={false} style={{ position: "absolute", top: -7, left: 10, color: theme.brand.purple, fontSize: 10 }}>
              Rivayet
            </Text>
            <Text allowFontScaling={false} style={{ color: theme.text.level1, fontSize: 12, fontWeight: "500" }}>
              {hadith?.rumor}
            </Text>
          </View>
          <View style={{ width: 10, backgroundColor: theme.success, height: 2 }} />
        </View>

        {/* Açıklama */}
        <View style={{ marginBottom: 5 }}>
          <Text allowFontScaling={false} style={{ fontStyle: "italic", color: theme.text.level1, fontSize: 14 }}>
            {hadith?.explanation}
          </Text>
        </View>

        {/* Navigasyon Butonları */}
        {!selectionHadiths && (
          <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 10 }}>
            <TouchableOpacity
              onPress={() => {
                const prevId = currentId <= 1 ? dailyHadiths.length : currentId - 1;
                setCurrentId(prevId);
              }}
            >
              <IconSymbol name="backward" family="FontAwesome5" size={16} color={theme.success} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setCurrentId(Math.floor(Math.random() * dailyHadiths.length) + 1)}
            >
              <IconSymbol name="shuffle" family="FontAwesome6" size={16} color={theme.success} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                const nextId = currentId >= dailyHadiths.length ? 1 : currentId + 1;
                setCurrentId(nextId);
              }}
            >
              <IconSymbol name="forward" family="FontAwesome5" size={16} color={theme.success} />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
};

export default Hadiths;
