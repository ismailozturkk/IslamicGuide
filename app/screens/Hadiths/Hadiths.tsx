import IconSymbol from "@/components/IconSymbol";
import { useSettings } from "@/context/SettingsContext";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import dailyHadiths from "./json/dailyHadiths.json";

const Hadiths = () => {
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

  // Ayar değiştiğinde veya ilk açılışta ID'yi belirle
  useEffect(() => {
    if (selectionHadiths) {
      setCurrentId(dayOfYear);
    } else {
      // Rastgele bir ID (1 ile toplam sayı arasında)
      setCurrentId(Math.floor(Math.random() * dailyHadiths.length) + 1);
    }
  }, [selectionHadiths]);

  // Seçili ID'ye göre hadisi bul, bulunamazsa ilkini göster (Hata önleyici)
  const hadith =
    dailyHadiths.find((item) => item.id === currentId) || dailyHadiths[0];

  return (
    <View style={{ width: "100%", paddingHorizontal: 15 }}>
      <View
        style={{
          backgroundColor: "#1e293b",
          paddingVertical: 10,
          paddingHorizontal: 15,
          borderRadius: 20,
          gap: 10,
          borderWidth: 1,
          borderColor: "#334155",
          shadowColor: "#000",
          shadowOffset: {
            width: 0,
            height: 2,
          },
          shadowOpacity: 0.25,
          shadowRadius: 3.84,
          elevation: 5,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "flex-start",
            alignItems: "flex-end",
          }}
        >
          <Text style={{ color: "#FBBF24", fontWeight: "bold", fontSize: 36 }}>
            {hadith?.id}
          </Text>
          <Text
            style={{ color: "#ffffffff", fontWeight: "700", paddingBottom: 5 }}
          >
            {selectionHadiths ? ". Günün Hadisi" : " Hadis Numarası"}
          </Text>
        </View>
        <View
          style={{
            position: "absolute",
            right: 10,
            top: 10,
            backgroundColor: "#00f7ff41",

            paddingHorizontal: 5,
            borderRadius: 20,
            borderColor: "#00f7ffff",
            borderWidth: 1,
            shadowColor: "#00f7ffff",
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 1,
            shadowRadius: 10,
            elevation: 20,
          }}
        >
          <Text style={{ color: "#00f7ffff", fontWeight: "bold" }}>
            {hadith?.category}
          </Text>
        </View>
        <Text style={{ color: "#41ffc0c5", fontWeight: "bold" }}>
          "{hadith?.hadith_text}"
        </Text>

        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginVertical: 5,
          }}
        >
          <View style={{ width: 10, backgroundColor: "#10b981", height: 2 }} />

          <View
            style={{
              flex: 1,
              backgroundColor: "#4992ff3f",
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderRadius: 10,
              //borderWidth: 1,
              borderColor: "#4992ffff",
            }}
          >
            <Text
              style={{
                position: "absolute",
                top: -7,
                left: 10,
                color: "#4992ffff",
                fontSize: 12,
              }}
            >
              Kaynak
            </Text>
            <Text style={styles.text}>{hadith?.source}</Text>
          </View>
          <View style={{ width: 10, backgroundColor: "#10b981", height: 2 }} />
          <View
            style={{
              flex: 1,
              backgroundColor: "#a556ff42",
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderRadius: 10,
              //borderWidth: 1,
              borderColor: "#a556ffff",
            }}
          >
            <Text
              style={{
                position: "absolute",
                top: -7,
                left: 10,
                color: "#a556ffff",
                fontSize: 12,
              }}
            >
              Rivayet
            </Text>
            <Text style={styles.text}>{hadith?.rumor}</Text>
          </View>
          <View style={{ width: 10, backgroundColor: "#10b981", height: 2 }} />
        </View>
        <View style={{ marginBottom: 5 }}>
          <Text style={{ fontStyle: "italic", color: "white" }}>
            {hadith?.explanation}
          </Text>
        </View>
        {!selectionHadiths && (
          <View
            style={{
              flexDirection: "row",
              justifyContent: "center",
              alignItems: "center",
              gap: 10,
            }}
          >
            <TouchableOpacity
              onPress={() => {
                const prevId =
                  currentId <= 1 ? dailyHadiths.length : currentId - 1;
                setCurrentId(prevId);
              }}
            >
              <IconSymbol
                name="backward"
                family="FontAwesome5"
                size={16}
                color="#10b981"
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                // Karıştır (Shuffle)
                setCurrentId(
                  Math.floor(Math.random() * dailyHadiths.length) + 1,
                );
              }}
            >
              <IconSymbol
                name="shuffle"
                family="FontAwesome6"
                size={16}
                color="#10b981"
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                const nextId =
                  currentId >= dailyHadiths.length ? 1 : currentId + 1;
                setCurrentId(nextId);
              }}
            >
              <IconSymbol
                name="forward"
                family="FontAwesome5"
                size={16}
                color="#10b981"
              />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
};

export default Hadiths;

const styles = StyleSheet.create({
  text: { color: "white" },
});
