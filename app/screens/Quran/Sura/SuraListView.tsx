import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import { useQuran } from "@/context/QuranContext";
import { useUserContent } from "@/context/UserContentContext";
import { useTheme } from "@/hooks/useTheme";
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
  const theme = useTheme();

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

  const normalizeText = (text: string) => {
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
    <View style={{ paddingTop: 50, flex: 1, backgroundColor: theme.ui.level1 }}>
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
              color={theme.text.level2}
            />
          </TouchableOpacity>

          <Text
            allowFontScaling={false}
            style={{ color: theme.accent, fontSize: 48, fontWeight: "bold" }}
          >
            Kur'an
          </Text>
          <IconSymbol
            name="book-open"
            family="MaterialCommunityIcons"
            size={20}
            color={theme.accent}
          />
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: theme.ui.level2,
            paddingHorizontal: 10,
            borderRadius: 25,
            marginTop: 10,
            borderRightWidth: 2,
            borderLeftWidth: 2,
            borderBottomWidth: 4,
            borderColor: theme.ui.level3,
          }}
        >
          <IconSymbol
            family="Ionicons"
            name="search-outline"
            size={18}
            color={theme.text.level2}
          />
          <TextInput
            allowFontScaling={false}
            placeholder="Sure adı, numarası, anlamı ara..."
            placeholderTextColor={theme.text.level4}
            onChangeText={(text) => setSearchQuery(text)}
            value={searchQuery}
            style={{
              color: theme.text.level1,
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
          backgroundColor: `${theme.success}22`,
          padding: 15,
          borderRadius: 15,
          borderWidth: 1,
          borderColor: theme.success,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <IconSymbol
            family="Ionicons"
            name="bookmark"
            size={24}
            color={theme.success}
          />
          <View>
            <Text
              allowFontScaling={false}
              style={{ color: theme.success, fontWeight: "bold", fontSize: 16 }}
            >
              {lastMemorizeBookmark ? "Ezberine Devam Et" : "Ezberlemeye Başla"}
            </Text>
            <Text
              allowFontScaling={false}
              style={{ color: theme.text.level1, fontSize: 13, marginTop: 2 }}
            >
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
            <Text
              allowFontScaling={false}
              style={{ color: theme.text.level4, fontSize: 16 }}
            >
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
                  backgroundColor: theme.ui.level3,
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
                    backgroundColor: theme.ui.level2,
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
                            ? `${theme.success}33`
                            : `${theme.ui.level4}80`,
                        }}
                      >
                        <Text
                          allowFontScaling={false}
                          style={{
                            color: isFullyMemorized
                              ? theme.success
                              : theme.text.level1,
                            fontSize: 16,
                            fontWeight: "bold",
                          }}
                        >
                          {item.index}
                        </Text>
                      </View>

                      <View>
                        <Text
                          allowFontScaling={false}
                          style={{
                            color: theme.accent,
                            fontSize: 16,
                            fontWeight: "bold",
                          }}
                        >
                          {item.turkishName}
                        </Text>
                        <Text
                          allowFontScaling={false}
                          style={{
                            color: theme.text.level4,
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
                        allowFontScaling={false}
                        style={{
                          color: theme.text.level3,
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
                        allowFontScaling={false}
                        style={{
                          color: theme.text.level1,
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
                      allowFontScaling={false}
                      style={{
                        color: isFullyMemorized
                          ? theme.success
                          : theme.text.level4,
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
                      color={
                        isFullyMemorized ? theme.success : theme.text.level4
                      }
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
                    <Text
                      allowFontScaling={false}
                      style={{ color: theme.text.level3, fontSize: 12 }}
                    >
                      Favorilenen
                    </Text>
                    <Text
                      allowFontScaling={false}
                      style={{
                        color: theme.error,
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
                      color={theme.error}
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
