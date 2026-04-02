import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import React, { useMemo, useState } from "react";
import {
  Dimensions,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import quranInfo from "@/json/QuranInfo.json";
import { router } from "expo-router";
import Markdown from "react-native-markdown-display";
import { SafeAreaView } from "react-native-safe-area-context";
import { useUserContent } from "../../../context/UserContentContext";
import { useTheme } from "@/hooks/useTheme";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

const Favorites = () => {
  const suraList = quranInfo?.sura || [];
  const { favorites, setFavorites } = useUserContent();
  const [catagories, setCatagories] = useState<string>("ayah");
  const theme = useTheme();

  const [expandedSuras, setExpandedSuras] = useState<string[]>([]);

  // İstatistikleri Hesaplama
  const stats = useMemo(() => {
    let suraCount = 0;
    let ayahCount = 0;
    let aiCount = 0;

    (favorites || []).forEach((fav) => {
      if (fav.item_type === "ayah_group" && Array.isArray(fav.content)) {
        suraCount += 1;
        ayahCount += fav.content.length;
      } else if (fav.item_type === "chatbot") {
        aiCount += 1;
      }
    });

    return { suraCount, ayahCount, aiCount };
  }, [favorites]);

  const displayData = useMemo(() => {
    if (catagories === "chatbot") {
      const chatbotFavs =
        favorites?.filter((fav) => fav.item_type === "chatbot") || [];
      return chatbotFavs.length > 0
        ? [{ id: "chatbot-group", isChatbot: true, data: chatbotFavs }]
        : [];
    }

    if (catagories === "ayah") {
      return (favorites || [])
        .filter(
          (fav) => fav.item_type === "ayah_group" && Array.isArray(fav.content),
        )
        .map((fav) => {
          const sortedData = [...fav.content].sort(
            (a, b) => Number(a.ayahIndex) - Number(b.ayahIndex),
          );

          return {
            id: fav.id,
            suraIndex: fav.item_id,
            data: sortedData,
            isChatbot: false,
          };
        })
        .sort((a, b) => Number(a.suraIndex) - Number(b.suraIndex));
    }

    return [];
  }, [favorites, catagories]);

  const handleRemoveFavoriteAyah = (suraIndex: any, ayahContent: any) => {
    setFavorites((prevFavorites: any[]) => {
      return prevFavorites
        .map((fav) => {
          if (
            fav.item_type === "ayah_group" &&
            String(fav.item_id) === String(suraIndex)
          ) {
            const newContent = fav.content.filter(
              (a: any) => String(a.ayahIndex) !== String(ayahContent.ayahIndex),
            );
            return { ...fav, content: newContent };
          }
          return fav;
        })
        .filter(
          (fav) =>
            !(fav.item_type === "ayah_group" && fav.content.length === 0),
        );
    });
  };

  const handleRemoveFavoriteChatbot = (item: any) => {
    setFavorites((prev: any[]) => prev.filter((fav) => fav.id !== item.id));
  };

  const toggleSura = (suraIndex: string) => {
    setExpandedSuras((prev) =>
      prev.includes(suraIndex)
        ? prev.filter((id) => id !== suraIndex)
        : [...prev, suraIndex],
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      <RamadanPattern opacity={0.3} />

      <FlatList
        data={displayData as any[]}
        keyExtractor={(item) => (item as any).id.toString()}
        contentContainerStyle={{ paddingBottom: 40 }}
        ListHeaderComponent={
          <View>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-around",
                alignItems: "center",
                marginBottom: 20,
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
                style={{ color: theme.accent, fontSize: 38, fontWeight: "bold" }}
              >
                Favoriler
              </Text>
              <IconSymbol
                family="Ionicons"
                name="heart"
                size={24}
                color={theme.accent}
              />
            </View>

            <View style={styles.statsContainer}>
              <View style={[styles.statBox, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}>
                <IconSymbol
                  family="MaterialCommunityIcons"
                  name="book-open-page-variant"
                  size={26}
                  color={theme.accent}
                />
                <Text
                  allowFontScaling={false}
                  style={[styles.statValue, { color: theme.accent }]}
                >
                  {stats.suraCount}
                </Text>
                <Text allowFontScaling={false} style={[styles.statLabel, { color: theme.text.level4 }]}>
                  Farklı Sure
                </Text>
              </View>

              <View style={[styles.statBox, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}>
                <IconSymbol
                  family="Ionicons"
                  name="list-circle"
                  size={28}
                  color={theme.success}
                />
                <Text
                  allowFontScaling={false}
                  style={[styles.statValue, { color: theme.success }]}
                >
                  {stats.ayahCount}
                </Text>
                <Text allowFontScaling={false} style={[styles.statLabel, { color: theme.text.level4 }]}>
                  Toplam Ayet
                </Text>
              </View>

              <View style={[styles.statBox, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}>
                <IconSymbol
                  family="Ionicons"
                  name="chatbubbles"
                  size={26}
                  color={theme.warning}
                />
                <Text
                  allowFontScaling={false}
                  style={[styles.statValue, { color: theme.warning }]}
                >
                  {stats.aiCount}
                </Text>
                <Text allowFontScaling={false} style={[styles.statLabel, { color: theme.text.level4 }]}>
                  Sohbet
                </Text>
              </View>
            </View>

            <View
              style={{
                flexDirection: "row",
                justifyContent: "center",
                alignItems: "center",
                paddingBottom: 15,
                gap: 20,
              }}
            >
              <TouchableOpacity onPress={() => setCatagories("ayah")}>
                <Text
                  allowFontScaling={false}
                  style={{
                    color: catagories === "ayah" ? theme.accent : theme.text.level2,
                    fontWeight: catagories === "ayah" ? "bold" : "normal",
                    fontSize: 16,
                  }}
                >
                  Ayetler
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setCatagories("chatbot")}>
                <Text
                  allowFontScaling={false}
                  style={{
                    color: catagories === "chatbot" ? theme.accent : theme.text.level2,
                    fontWeight: catagories === "chatbot" ? "bold" : "normal",
                    fontSize: 16,
                  }}
                >
                  Yapay Zeka
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={{ alignItems: "center", marginTop: 50 }}>
            <IconSymbol
              family="Ionicons"
              name="heart-dislike-outline"
              size={60}
              color={theme.ui.level3}
            />
            <Text
              allowFontScaling={false}
              style={{ color: theme.text.level3, marginTop: 15, fontSize: 16 }}
            >
              Henüz bu kategoride favori içeriğiniz yok.
            </Text>
          </View>
        }
        renderItem={({ item }: any) => {
          if (item.isChatbot) {
            return (
              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={item.data}
                keyExtractor={(chatItem) => chatItem.id.toString()}
                snapToInterval={SCREEN_WIDTH * 0.85 + 16}
                decelerationRate="fast"
                contentContainerStyle={{ paddingLeft: 16, paddingRight: 8 }}
                renderItem={({ item: chatItem }: any) => {
                  const content = chatItem.content;
                  return (
                    <View
                      style={[
                        styles.card,
                        {
                          width: SCREEN_WIDTH * 0.85,
                          marginRight: 16,
                          marginBottom: 15,
                          maxHeight: SCREEN_HEIGHT * 0.6,
                          backgroundColor: theme.ui.level2,
                          borderColor: theme.ui.level3,
                        },
                      ]}
                    >
                      <View style={styles.cardHeader}>
                        <View
                          style={[
                            styles.badge,
                            { backgroundColor: `${theme.success}33` },
                          ]}
                        >
                          <Text
                            allowFontScaling={false}
                            style={[styles.badgeText, { color: theme.success }]}
                          >
                            Yapay Zeka
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => handleRemoveFavoriteChatbot(chatItem)}
                        >
                          <IconSymbol
                            family="Ionicons"
                            name="heart"
                            size={24}
                            color="#ef4444"
                          />
                        </TouchableOpacity>
                      </View>

                      <ScrollView
                        nestedScrollEnabled
                        showsVerticalScrollIndicator={true}
                      >
                        {content?.question && (
                          <View
                            style={{
                              backgroundColor: theme.ui.level1,
                              padding: 12,
                              borderRadius: 10,
                              marginBottom: 12,
                              borderLeftWidth: 3,
                              borderColor: theme.warning,
                            }}
                          >
                            <Text
                              allowFontScaling={false}
                              style={{
                                color: theme.text.level3,
                                fontStyle: "italic",
                                fontSize: 13,
                              }}
                            >
                              <Text
                                allowFontScaling={false}
                                style={{ color: theme.warning, fontWeight: "bold" }}
                              >
                                Soru:{" "}
                              </Text>
                              {content.question}
                            </Text>
                          </View>
                        )}

                        <Markdown style={{
                          body: { color: theme.text.level1, fontSize: 15, lineHeight: 24 },
                          heading1: { color: theme.accent, marginTop: 10, marginBottom: 5 },
                          heading2: { color: theme.accent, marginTop: 10, marginBottom: 5 },
                          strong: { color: theme.accent, fontWeight: "bold" },
                          code_inline: { backgroundColor: theme.ui.level1, color: theme.accent, padding: 4, borderRadius: 5 },
                          paragraph: { marginBottom: 10 },
                        }}>
                          {content?.text}
                        </Markdown>
                      </ScrollView>
                    </View>
                  );
                }}
              />
            );
          }

          if (!item.isChatbot && catagories === "ayah") {
            const isExpanded = expandedSuras.includes(String((item as any).suraIndex));
            const ayahNumbersStr = (item as any).data.map((a: any) => a.ayahIndex).join(", ");

            return (
              <View style={{ marginBottom: 15 }}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => toggleSura(String(item.suraIndex))}
                  style={[
                    styles.accordionHeader,
                    { marginHorizontal: 16, backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      allowFontScaling={false}
                      style={[styles.accordionTitle, { color: theme.accent }]}
                    >
                      {suraList[(item as any).suraIndex - 1]?.turkishName}
                    </Text>
                    <Text
                      allowFontScaling={false}
                      style={[styles.accordionSubTitle, { color: theme.success }]}
                    >
                      {(item as any).data.length} Ayet Favorilendi (Ayetler:{" "}
                      {ayahNumbersStr})
                    </Text>
                  </View>
                  <IconSymbol
                    family="Ionicons"
                    name={isExpanded ? "chevron-up" : "chevron-down"}
                    size={24}
                    color={theme.accent}
                  />
                </TouchableOpacity>

                {isExpanded && (
                  <FlatList
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    data={(item as any).data}
                    keyExtractor={(contentObj: any) =>
                      `${(item as any).suraIndex}-${contentObj.ayahIndex}`
                    }
                    snapToInterval={SCREEN_WIDTH * 0.85 + 16}
                    decelerationRate="fast"
                    contentContainerStyle={{
                      paddingTop: 15,
                      paddingLeft: 16,
                      paddingRight: 8,
                    }}
                    renderItem={({ item: content }: any) => (
                      <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => {
                          router.push({
                            pathname: "../Quran/Sura/Sura",
                            params: { index: content?.suraIndex.toString() },
                          });
                        }}
                      >
                        <View
                          style={[
                            styles.card,
                            {
                              width: SCREEN_WIDTH * 0.85,
                              marginRight: 16,
                              backgroundColor: theme.ui.level2,
                              borderColor: theme.ui.level3,
                            },
                          ]}
                        >
                          <View style={styles.cardHeader}>
                            <View style={[styles.badge, { backgroundColor: `${theme.ui.level4}80` }]}>
                              <Text
                                allowFontScaling={false}
                                style={[styles.badgeText, { color: theme.text.level1 }]}
                              >
                                {content?.suraIndex}. Sure, {content?.ayahIndex}
                                . Ayet
                              </Text>
                            </View>
                            <TouchableOpacity
                              onPress={() =>
                                handleRemoveFavoriteAyah(
                                  (item as any).suraIndex,
                                  content,
                                )
                              }
                            >
                              <IconSymbol
                                family="Ionicons"
                                name="heart"
                                size={24}
                                color={theme.error}
                              />
                            </TouchableOpacity>
                          </View>
                          <Text
                            allowFontScaling={false}
                            style={[styles.arabicText, { color: theme.text.level1 }]}
                          >
                            {content?.arabicText}
                          </Text>
                          {content?.translation && (
                            <Text
                              allowFontScaling={false}
                              style={[styles.translationText, { color: theme.text.level3 }]}
                            >
                              {content.translation}
                            </Text>
                          )}
                        </View>
                      </TouchableOpacity>
                    )}
                  />
                )}
              </View>
            );
          }
          return null;
        }}
      />
    </SafeAreaView>
  );
};

export default Favorites;

const styles = StyleSheet.create({
  accordionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
  },
  accordionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 4,
  },
  accordionSubTitle: {
    fontSize: 13,
    fontWeight: "600",
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 20,
    gap: 10,
  },
  statBox: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 15,
    borderWidth: 1,
  },
  statValue: {
    fontSize: 22,
    fontWeight: "bold",
    marginTop: 6,
  },
  statLabel: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: "600",
  },
  card: {
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  badgeText: { fontSize: 14, fontWeight: "bold" },
  arabicText: {
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "right",
    lineHeight: 40,
    marginBottom: 10,
  },
  translationText: { fontSize: 15, lineHeight: 22 },
});
