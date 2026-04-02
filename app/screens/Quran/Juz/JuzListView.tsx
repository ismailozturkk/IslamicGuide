import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import { useQuran } from "@/context/QuranContext";
import juzMapping from "@/json/JuzMapping.json";
import quranInfo from "@/json/QuranInfo.json";
import { useTheme } from "@/hooks/useTheme";
import { router } from "expo-router";
import React, { useMemo } from "react";
import { FlatList, Text, TouchableOpacity, View } from "react-native";

// Secde Ayetleri Listesi (SureNo-AyetNo)
const SAJDAH_AYAHS = [
  "7-206",
  "13-15",
  "16-50",
  "17-109",
  "19-58",
  "22-18",
  "25-60",
  "27-26",
  "32-15",
  "38-24",
  "41-38",
  "53-62",
  "84-21",
  "96-19",
];

const JuzListView = () => {
  const { quranState, toggleJuzRead } = useQuran();
  const { readJuzList, lastReadBookmark } = quranState;
  const theme = useTheme();

  // Eksik olan matematiksel hesaplama kısmını tam olarak ekledik:
  const cuzData = useMemo(() => {
    return juzMapping.map((cuz) => {
      let surasList = [];
      let totalAyahs = 0;
      let sajdahsInJuz = [];

      for (let s = cuz.start.sura; s <= cuz.end.sura; s++) {
        const suraInfo = quranInfo.sura.find((x) => x.index === s);
        if (!suraInfo) continue;

        let startA = s === cuz.start.sura ? cuz.start.ayah : 1;
        let endA = s === cuz.end.sura ? cuz.end.ayah : suraInfo.verseCount;

        surasList.push(`${suraInfo.turkishName} (${startA}-${endA})`);
        totalAyahs += endA - startA + 1;

        for (let a = startA; a <= endA; a++) {
          if (SAJDAH_AYAHS.includes(`${s}-${a}`)) {
            sajdahsInJuz.push(`${suraInfo.turkishName} (${a}. Ayet)`);
          }
        }
      }

      return {
        ...cuz,
        surasListText: surasList.join(", "),
        totalAyahs,
        sajdahsInJuz,
      };
    });
  }, []);

  const nextUnreadJuz = useMemo(() => {
    for (let i = 1; i <= 30; i++) {
      if (!readJuzList.includes(i)) return i;
    }
    return 30;
  }, [readJuzList]);

  return (
    <View style={{ paddingTop: 50, flex: 1, backgroundColor: theme.ui.level1 }}>
      <RamadanPattern opacity={0.3} />
      <View
        style={{
          paddingHorizontal: 15,
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 15,
        }}
      >
        <TouchableOpacity onPress={router.back}>
          <IconSymbol
            family="MaterialCommunityIcons"
            name="keyboard-backspace"
            size={28}
            color={theme.text.level2}
          />
        </TouchableOpacity>
        <Text
          allowFontScaling={false}
          style={{ color: theme.accent, fontSize: 40, fontWeight: "bold" }}
        >
          Hatim
        </Text>
        <IconSymbol
          name="book-open"
          family="MaterialCommunityIcons"
          size={20}
          color={theme.accent}
        />
      </View>

      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => {
          if (lastReadBookmark) {
            router.push({
              pathname: "./Juz",
              params: {
                cuzNo: lastReadBookmark.cuzNo.toString(),
                targetAyah: lastReadBookmark.ayahIndex.toString(),
              },
            });
          } else {
            router.push({
              pathname: "./Juz",
              params: { cuzNo: nextUnreadJuz.toString() },
            });
          }
        }}
        style={{
          marginHorizontal: 15,
          marginBottom: 15,
          backgroundColor: `${theme.accent}22`,
          padding: 15,
          borderRadius: 15,
          borderWidth: 1,
          borderColor: theme.accent,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <IconSymbol
            family="Ionicons"
            name="bookmark"
            size={24}
            color={theme.accent}
          />
          <View>
            <Text
              allowFontScaling={false}
              style={{ color: theme.accent, fontWeight: "bold", fontSize: 16 }}
            >
              {lastReadBookmark ? "Kaldığın Yerden Devam Et" : "Sıradaki Cüz"}
            </Text>
            <Text
              allowFontScaling={false}
              style={{ color: theme.text.level1, fontSize: 13, marginTop: 2 }}
            >
              {lastReadBookmark
                ? `${lastReadBookmark.cuzNo}. Cüz, ${quranInfo.sura.find((s) => s.index === lastReadBookmark.suraIndex)?.turkishName} Suresi, ${lastReadBookmark.ayahIndex}. Ayet`
                : `${nextUnreadJuz}. Cüz'e başla`}
            </Text>
          </View>
        </View>
      </TouchableOpacity>

      <FlatList
        data={cuzData}
        keyExtractor={(item) => item.cuz.toString()}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 15,
          gap: 10,
          paddingBottom: 40,
        }}
        renderItem={({ item }) => {
          const isRead = readJuzList.includes(item.cuz);
          return (
            <TouchableOpacity
              onPress={() =>
                router.push({
                  pathname: "./Juz",
                  params: { cuzNo: item.cuz.toString() },
                })
              }
              activeOpacity={0.8}
            >
              <View
                style={{
                  backgroundColor: theme.ui.level3,
                  paddingBottom: 6,
                  paddingHorizontal: 2,
                  borderRadius: 25,
                }}
              >
                <View
                  style={{
                    padding: 15,
                    borderRadius: 20,
                    backgroundColor: theme.ui.level2,
                    gap: 10,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 12,
                      }}
                    >
                      <View
                        style={{
                          justifyContent: "center",
                          alignItems: "center",
                          width: 45,
                          height: 45,
                          borderRadius: 15,
                          backgroundColor: isRead ? `${theme.success}33` : `${theme.ui.level4}80`,
                        }}
                      >
                        <Text
                          allowFontScaling={false}
                          style={{
                            color: isRead ? theme.success : theme.text.level1,
                            fontSize: 18,
                            fontWeight: "bold",
                          }}
                        >
                          {item.cuz}
                        </Text>
                      </View>
                      <View>
                        <Text
                          allowFontScaling={false}
                          style={{
                            color: theme.text.level1,
                            fontSize: 18,
                            fontWeight: "bold",
                          }}
                        >
                          {item.cuz}. Cüz
                        </Text>
                        <Text
                          allowFontScaling={false}
                          style={{
                            color: theme.text.level3,
                            fontSize: 12,
                            fontWeight: "bold",
                            marginTop: 2,
                          }}
                        >
                          Toplam {item.totalAyahs} Ayet
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      onPress={() => toggleJuzRead(item.cuz)}
                      style={{ padding: 5 }}
                    >
                      <IconSymbol
                        family="Ionicons"
                        name={isRead ? "checkmark-circle" : "ellipse-outline"}
                        size={28}
                        color={isRead ? theme.success : theme.text.level4}
                      />
                    </TouchableOpacity>
                  </View>

                  {/* Detay Kısmı Geri Getirildi */}
                  <View
                    style={{
                      backgroundColor: theme.ui.level1,
                      padding: 10,
                      borderRadius: 12,
                      marginTop: 5,
                    }}
                  >
                    <Text
                      allowFontScaling={false}
                      style={{ color: theme.text.level3, fontSize: 13, lineHeight: 20 }}
                    >
                      <Text
                        allowFontScaling={false}
                        style={{ color: theme.accent, fontWeight: "bold" }}
                      >
                        İçerik:{" "}
                      </Text>
                      {item.surasListText}
                    </Text>

                    {item.sajdahsInJuz.length > 0 && (
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          backgroundColor: `${theme.warning}22`,
                          padding: 8,
                          borderRadius: 8,
                          marginTop: 10,
                        }}
                      >
                        <IconSymbol
                          family="MaterialCommunityIcons"
                          name="hands-pray"
                          size={18}
                          color={theme.warning}
                        />
                        <Text
                          allowFontScaling={false}
                          style={{
                            color: theme.warning,
                            fontSize: 12,
                            fontWeight: "bold",
                            marginLeft: 8,
                            flex: 1,
                          }}
                        >
                          Secde Ayeti: {item.sajdahsInJuz.join(", ")}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
};

export default JuzListView;
