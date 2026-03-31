import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import { useQuran } from "@/context/QuranContext";
import { useUserContent } from "@/context/UserContentContext";
import quran from "@/json/Quran.json";
import quranInfo from "@/json/QuranInfo.json";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const SuraListView = () => {
  const sura = quran?.sura;
  const info = quranInfo?.sura;
  const [searchQuery, setSearchQuery] = useState("");

  const { favorites } = useUserContent();
  const { quranState, toggleSuraMemorized } = useQuran();

  const lastMemorizeBookmark = quranState.lastMemorizeBookmark;

  const suraCountList = (favorites || [])
    .filter(
      (fav) => fav.item_type === "ayah_group" && Array.isArray(fav.content),
    )
    .map((fav) => ({
      suraIndex: fav.item_id,
      count: fav.content.length,
    }))
    .sort((a, b) => Number(a.suraIndex) - Number(b.suraIndex));

  const suraMap = Object.fromEntries(sura.map((s) => [s.index, s.name]));

  const mergedData = info.map((infoItem) => ({
    ...infoItem,
    arabicName: suraMap[infoItem.index] || "",
  }));

  const normalizeText = (text) => {
    if (!text) return "";
    return text
      .toLocaleLowerCase("tr-TR")
      .replace(/â/g, "a")
      .replace(/î/g, "i")
      .replace(/û/g, "u");
  };

  const filteredData = mergedData.filter((item) => {
    if (!searchQuery) return true;
    const query = normalizeText(searchQuery);

    return (
      item.index.toString().includes(query) ||
      normalizeText(item.turkishName).includes(query) ||
      item.arabicName.includes(query) ||
      normalizeText(item.meaning).includes(query) ||
      (item.description?.tr
        ? normalizeText(item.description.tr).includes(query)
        : false)
    );
  });

  // Hiç ezberlenmemiş (veya tamamen bitmemiş) ilk sureyi bul
  const nextUnmemorizedSura = useMemo(() => {
    for (let i = 1; i <= 114; i++) {
      const suraInfo = quranInfo.sura.find((s) => s.index === i);
      const memCount = quranState.memorizedAyahs?.[i]?.length || 0;
      if (suraInfo && memCount < suraInfo.verseCount) return i;
    }
    return 1;
  }, [quranState.memorizedAyahs]);

  return (
    <View style={{ paddingTop: 50, flex: 1, backgroundColor: "#0F172A" }}>
      <RamadanPattern opacity={0.3} />

      <View style={{ justifyContent: "center", alignItems: "center" }}>
        <View
          style={{
            width: "100%",
            paddingHorizontal: 15,
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <TouchableOpacity onPress={router.back}>
            <IconSymbol
              family="MaterialCommunityIcons"
              name="keyboard-backspace"
              size={28}
              color="#7495e2"
            />
          </TouchableOpacity>

          <Text style={{ color: "#7495e2", fontSize: 48, fontWeight: "bold" }}>
            Kur'an
          </Text>
          <IconSymbol
            name="book-open"
            family="MaterialCommunityIcons"
            size={20}
            color="#7495e2"
          />
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "#1e293b",
            paddingHorizontal: 10,
            borderRadius: 25,
            marginTop: 10,
            borderRightWidth: 2,
            borderLeftWidth: 2,
            borderBottomWidth: 4,
            borderColor: "#28374d",
          }}
        >
          <IconSymbol
            family="Ionicons"
            name="search-outline"
            size={18}
            color="#7495e2"
          />
          <TextInput
            placeholder="Sure adı, numarası, anlamı ara..."
            placeholderTextColor={"#7495e262"}
            onChangeText={(text) => setSearchQuery(text)}
            value={searchQuery}
            style={{
              color: "#7495e2",
              fontSize: 16,
              fontWeight: "bold",
              borderRadius: 10,
              width: "85%",
              paddingVertical: 8,
              paddingLeft: 5,
            }}
          />
        </View>
      </View>

      {/* EZBERDE KALDIĞIM YER (BANNER) */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => {
          if (lastMemorizeBookmark) {
            router.push({
              pathname: "./Sura",
              params: {
                index: lastMemorizeBookmark.suraIndex.toString(),
                targetAyah: lastMemorizeBookmark.ayahIndex.toString(),
              },
            });
          } else {
            router.push({
              pathname: "./Sura",
              params: { index: nextUnmemorizedSura.toString() },
            });
          }
        }}
        style={{
          marginHorizontal: 15,
          marginTop: 15,
          marginBottom: 5,
          backgroundColor: "#10b98133",
          padding: 15,
          borderRadius: 15,
          borderWidth: 1,
          borderColor: "#10b981",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <IconSymbol
            family="Ionicons"
            name="bookmark"
            size={24}
            color="#10b981"
          />
          <View>
            <Text
              style={{ color: "#10b981", fontWeight: "bold", fontSize: 16 }}
            >
              {lastMemorizeBookmark ? "Ezberine Devam Et" : "Ezberlemeye Başla"}
            </Text>
            <Text style={{ color: "#fff", fontSize: 13, marginTop: 2 }}>
              {lastMemorizeBookmark
                ? `${quranInfo.sura.find((s) => s.index === lastMemorizeBookmark.suraIndex)?.turkishName} Suresi, ${lastMemorizeBookmark.ayahIndex}. Ayet`
                : `${quranInfo.sura.find((s) => s.index === nextUnmemorizedSura)?.turkishName} Suresi ile başla`}
            </Text>
          </View>
        </View>
      </TouchableOpacity>

      <FlatList
        data={filteredData}
        keyExtractor={(item, index) => item.index.toString() + index}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 15,
          gap: 10,
          paddingBottom: 40,
          paddingTop: 10,
        }}
        ListEmptyComponent={
          <View style={{ padding: 20, alignItems: "center" }}>
            <Text style={{ color: "#7495e262", fontSize: 16 }}>
              Arama kriterlerine uygun sure bulunamadı.
            </Text>
          </View>
        }
        renderItem={({ item, index }) => {
          // YENİ: Ayet bazlı tamamlanma kontrolü
          const memorizedCount =
            quranState.memorizedAyahs?.[item.index]?.length || 0;
          const isFullyMemorized = memorizedCount === item.verseCount;

          return (
            <TouchableOpacity
              onPress={() => {
                router.push({
                  pathname: "./Sura",
                  params: { index: item.index.toString() },
                });
              }}
              activeOpacity={0.8}
            >
              <View
                style={{
                  flex: 1,
                  backgroundColor: "#28374d",
                  paddingBottom: 3,
                  paddingLeft: 2,
                  paddingRight: 2,
                  borderRadius: 25,
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.25,
                  shadowRadius: 3.84,
                  elevation: 5,
                }}
              >
                <View
                  style={{
                    gap: 10,
                    paddingHorizontal: 10,
                    paddingVertical: 15,
                    borderRadius: 20,
                    backgroundColor: "#1e293b",
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      gap: 5,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 10,
                        width: "25%",
                      }}
                    >
                      <View
                        style={{
                          justifyContent: "center",
                          alignItems: "center",
                          width: 30,
                          height: 30,
                          borderRadius: 10,
                          backgroundColor: isFullyMemorized
                            ? "#10b9814b"
                            : "#03a8f44b",
                        }}
                      >
                        <Text
                          style={{
                            color: isFullyMemorized ? "#10b981" : "#50c7ff",
                            fontSize: 16,
                            fontWeight: "bold",
                          }}
                        >
                          {item.index}
                        </Text>
                      </View>

                      <View>
                        <Text
                          style={{
                            color: "#7495e2",
                            fontSize: 16,
                            fontWeight: "bold",
                          }}
                        >
                          {item.turkishName}
                        </Text>
                        <Text
                          style={{
                            color: "#7495e2",
                            fontSize: 10,
                            fontWeight: "bold",
                          }}
                        >
                          {item.meaning}
                        </Text>
                      </View>
                    </View>
                    <View
                      style={{
                        justifyContent: "center",
                        alignItems: "center",
                        width: "35%",
                      }}
                    >
                      <Text
                        style={{
                          color: "#7495e2",
                          fontSize: 10,
                          fontWeight: "bold",
                          textAlign: "center",
                        }}
                      >
                        {item.description.tr}
                      </Text>
                    </View>
                    <View style={{ justifyContent: "center", width: "25%" }}>
                      <Text
                        style={{
                          color: "#ffed93",
                          fontSize: 24,
                          fontWeight: "bold",
                          textAlign: "right",
                        }}
                      >
                        {item.arabicName}
                      </Text>
                    </View>
                  </View>
                </View>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-around",
                    paddingTop: 3,
                  }}
                >
                  {/* YENİ: İLERLEME GÖSTERGESİ */}
                  <TouchableOpacity
                    onPress={() =>
                      toggleSuraMemorized(item.index, item.verseCount)
                    }
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 5,
                      padding: 5,
                    }}
                  >
                    <Text
                      style={{
                        color: isFullyMemorized ? "#10b981" : "#7495e2",
                        fontSize: 12,
                        fontWeight: isFullyMemorized ? "bold" : "normal",
                      }}
                    >
                      {isFullyMemorized
                        ? "Ezberlendi"
                        : `Ezber (${memorizedCount}/${item.verseCount})`}
                    </Text>
                    <IconSymbol
                      family="MaterialCommunityIcons"
                      name={
                        isFullyMemorized
                          ? "check-circle"
                          : "checkbox-blank-circle-outline"
                      }
                      size={16}
                      color={isFullyMemorized ? "#10b981" : "#7495e2"}
                    />
                  </TouchableOpacity>

                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 5,
                      padding: 5,
                    }}
                  >
                    <Text style={{ color: "#7495e2", fontSize: 12 }}>
                      Favorilenen
                    </Text>
                    <Text
                      style={{
                        color: "#ef4444",
                        fontSize: 12,
                        fontWeight: "bold",
                      }}
                    >
                      {suraCountList.find(
                        (s) => s.suraIndex === (index + 1).toString(),
                      )?.count || 0}
                    </Text>
                    <IconSymbol
                      family="Ionicons"
                      name="heart"
                      size={12}
                      color="#ef4444"
                    />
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

export default SuraListView;
