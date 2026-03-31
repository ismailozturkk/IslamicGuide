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

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

const Favorites = () => {
  const suraList = quranInfo?.sura || [];
  const { favorites, setFavorites } = useUserContent();
  const [catagories, setCatagories] = useState("ayah");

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

  const handleRemoveFavoriteAyah = (suraIndex, ayahContent) => {
    setFavorites((prevFavorites) => {
      return prevFavorites
        .map((fav) => {
          if (
            fav.item_type === "ayah_group" &&
            String(fav.item_id) === String(suraIndex)
          ) {
            const newContent = fav.content.filter(
              (a) => String(a.ayahIndex) !== String(ayahContent.ayahIndex),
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

  const handleRemoveFavoriteChatbot = (item) => {
    setFavorites((prev) => prev.filter((fav) => fav.id !== item.id));
  };

  const toggleSura = (suraIndex: string) => {
    setExpandedSuras((prev) =>
      prev.includes(suraIndex)
        ? prev.filter((id) => id !== suraIndex)
        : [...prev, suraIndex],
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0F172A" }}>
      <RamadanPattern opacity={0.3} />

      <FlatList
        data={displayData}
        keyExtractor={(item) => item.id.toString()}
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
                  color="#7495e2"
                />
              </TouchableOpacity>
              <Text
                style={{ color: "#7495e2", fontSize: 38, fontWeight: "bold" }}
              >
                Favoriler
              </Text>
              <IconSymbol
                family="Ionicons"
                name="heart"
                size={24}
                color="#7495e2"
              />
            </View>

            <View style={styles.statsContainer}>
              <View style={styles.statBox}>
                <IconSymbol
                  family="MaterialCommunityIcons"
                  name="book-open-page-variant"
                  size={26}
                  color="#50c7ff"
                />
                <Text style={[styles.statValue, { color: "#50c7ff" }]}>
                  {stats.suraCount}
                </Text>
                <Text style={styles.statLabel}>Farklı Sure</Text>
              </View>

              <View style={styles.statBox}>
                <IconSymbol
                  family="Ionicons"
                  name="list-circle"
                  size={28}
                  color="#10b981"
                />
                <Text style={[styles.statValue, { color: "#10b981" }]}>
                  {stats.ayahCount}
                </Text>
                <Text style={styles.statLabel}>Toplam Ayet</Text>
              </View>

              <View style={styles.statBox}>
                <IconSymbol
                  family="Ionicons"
                  name="chatbubbles"
                  size={26}
                  color="#f59e0b"
                />
                <Text style={[styles.statValue, { color: "#f59e0b" }]}>
                  {stats.aiCount}
                </Text>
                <Text style={styles.statLabel}>Sohbet</Text>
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
                  style={{
                    color: catagories === "ayah" ? "#FFD600" : "#7495e2",
                    fontWeight: catagories === "ayah" ? "bold" : "normal",
                    fontSize: 16,
                  }}
                >
                  Ayetler
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setCatagories("chatbot")}>
                <Text
                  style={{
                    color: catagories === "chatbot" ? "#FFD600" : "#7495e2",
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
              color="#334155"
            />
            <Text style={{ color: "#94A3B8", marginTop: 15, fontSize: 16 }}>
              Henüz bu kategoride favori içeriğiniz yok.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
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
                renderItem={({ item: chatItem }) => {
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
                        },
                      ]}
                    >
                      <View style={styles.cardHeader}>
                        <View
                          style={[
                            styles.badge,
                            { backgroundColor: "#10b9814b" },
                          ]}
                        >
                          <Text
                            style={[styles.badgeText, { color: "#10b981" }]}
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
                              backgroundColor: "#0F172A",
                              padding: 12,
                              borderRadius: 10,
                              marginBottom: 12,
                              borderLeftWidth: 3,
                              borderColor: "#f59e0b",
                            }}
                          >
                            <Text
                              style={{
                                color: "#94A3B8",
                                fontStyle: "italic",
                                fontSize: 13,
                              }}
                            >
                              <Text
                                style={{ color: "#f59e0b", fontWeight: "bold" }}
                              >
                                Soru:{" "}
                              </Text>
                              {content.question}
                            </Text>
                          </View>
                        )}

                        <Markdown style={markdownStyles}>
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
            const isExpanded = expandedSuras.includes(String(item.suraIndex));
            const ayahNumbersStr = item.data.map((a) => a.ayahIndex).join(", ");

            return (
              <View style={{ marginBottom: 15 }}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => toggleSura(String(item.suraIndex))}
                  style={[styles.accordionHeader, { marginHorizontal: 16 }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.accordionTitle}>
                      {suraList[item.suraIndex - 1]?.turkishName}
                    </Text>
                    <Text style={styles.accordionSubTitle}>
                      {item.data.length} Ayet Favorilendi (Ayetler:{" "}
                      {ayahNumbersStr})
                    </Text>
                  </View>
                  <IconSymbol
                    family="Ionicons"
                    name={isExpanded ? "chevron-up" : "chevron-down"}
                    size={24}
                    color="#7495e2"
                  />
                </TouchableOpacity>

                {isExpanded && (
                  <FlatList
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    data={item.data}
                    keyExtractor={(contentObj) =>
                      `${item.suraIndex}-${contentObj.ayahIndex}`
                    }
                    snapToInterval={SCREEN_WIDTH * 0.85 + 16}
                    decelerationRate="fast"
                    contentContainerStyle={{
                      paddingTop: 15,
                      paddingLeft: 16,
                      paddingRight: 8,
                    }}
                    renderItem={({ item: content }) => (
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
                            },
                          ]}
                        >
                          <View style={styles.cardHeader}>
                            <View style={styles.badge}>
                              <Text style={styles.badgeText}>
                                {content?.suraIndex}. Sure, {content?.ayahIndex}
                                . Ayet
                              </Text>
                            </View>
                            <TouchableOpacity
                              onPress={() =>
                                handleRemoveFavoriteAyah(
                                  item.suraIndex,
                                  content,
                                )
                              }
                            >
                              <IconSymbol
                                family="Ionicons"
                                name="heart"
                                size={24}
                                color="#ef4444"
                              />
                            </TouchableOpacity>
                          </View>
                          <Text style={styles.arabicText}>
                            {content?.arabicText}
                          </Text>
                          {content?.translation && (
                            <Text style={styles.translationText}>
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
        }}
      />
    </SafeAreaView>
  );
};

export default Favorites;

const markdownStyles = StyleSheet.create({
  body: { color: "#F8FAFC", fontSize: 15, lineHeight: 24 },
  heading1: { color: "#7495e2", marginTop: 10, marginBottom: 5 },
  heading2: { color: "#7495e2", marginTop: 10, marginBottom: 5 },
  strong: { color: "#FFD600", fontWeight: "bold" },
  code_inline: {
    backgroundColor: "#0F172A",
    color: "#38bdf8",
    padding: 4,
    borderRadius: 5,
  },
  paragraph: { marginBottom: 10 },
});

const styles = StyleSheet.create({
  accordionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#1e293b",
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#334155",
  },
  accordionTitle: {
    color: "#7495e2",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 4,
  },
  accordionSubTitle: {
    color: "#10b981",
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
    backgroundColor: "#1e293b",
    paddingVertical: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#334155",
  },
  statValue: {
    fontSize: 22,
    fontWeight: "bold",
    marginTop: 6,
  },
  statLabel: {
    color: "#94A3B8",
    fontSize: 12,
    marginTop: 2,
    fontWeight: "600",
  },
  card: {
    backgroundColor: "#1e293b",
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#334155",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  badge: {
    backgroundColor: "#03a8f44b",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  badgeText: { color: "#03A9F4", fontSize: 14, fontWeight: "bold" },
  arabicText: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#ffed93",
    textAlign: "right",
    lineHeight: 40,
    marginBottom: 10,
  },
  translationText: { fontSize: 15, color: "#94A3B8", lineHeight: 22 },
});
