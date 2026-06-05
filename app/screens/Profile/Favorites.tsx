import AIResponseRenderer from "@/components/ai-cards/AIResponseRenderer";
import AssistantSheet, { AyahInfo, HadithInfo } from "@/components/AssistantSheet";
import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import { useTheme } from "@/hooks/useTheme";
import quranInfo from "@/json/quran/core/QuranInfo.json";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Markdown from "react-native-markdown-display";
import { SafeAreaView } from "react-native-safe-area-context";
import { useUserContent } from "../../../context/UserContentContext";

type Tab = "ayah" | "chatbot";

const Favorites = () => {
  const suraList = quranInfo?.sura || [];
  const { favorites, setFavorites } = useUserContent();
  const [tab, setTab] = useState<Tab>("ayah");
  const [aiAyah, setAiAyah] = useState<AyahInfo | null>(null);
  const theme = useTheme();

  // ── İstatistikler ──────────────────────────────────────
  const stats = useMemo(() => {
    let suraCount = 0,
      ayahCount = 0,
      aiCount = 0;
    (favorites || []).forEach((fav) => {
      if (fav.item_type === "ayah_group" && Array.isArray(fav.content)) {
        suraCount++;
        ayahCount += fav.content.length;
      } else if (fav.item_type === "chatbot") {
        aiCount++;
      }
    });
    return { suraCount, ayahCount, aiCount };
  }, [favorites]);

  // ── Görüntülenecek Veri ────────────────────────────────
  const displayData = useMemo(() => {
    if (tab === "chatbot") {
      const chatbotFavs =
        favorites?.filter((f) => f.item_type === "chatbot") || [];
      return chatbotFavs.length > 0
        ? [{ id: "chatbot-group", isChatbot: true, data: chatbotFavs }]
        : [];
    }
    return (favorites || [])
      .filter((f) => f.item_type === "ayah_group" && Array.isArray(f.content))
      .map((fav) => ({
        id: fav.id,
        suraIndex: fav.item_id,
        data: [...fav.content].sort(
          (a, b) => Number(a.ayahIndex) - Number(b.ayahIndex),
        ),
        isChatbot: false,
      }))
      .sort((a, b) => Number(a.suraIndex) - Number(b.suraIndex));
  }, [favorites, tab]);

  // ── Silme İşlemleri ────────────────────────────────────
  const removeAyah = (suraIndex: any, ayahContent: any) => {
    setFavorites((prev: any[]) =>
      prev
        .map((fav) =>
          fav.item_type === "ayah_group" &&
          String(fav.item_id) === String(suraIndex)
            ? {
                ...fav,
                content: fav.content.filter(
                  (a: any) =>
                    String(a.ayahIndex) !== String(ayahContent.ayahIndex),
                ),
              }
            : fav,
        )
        .filter(
          (fav) =>
            !(fav.item_type === "ayah_group" && fav.content.length === 0),
        ),
    );
  };

  const removeChatbot = (item: any) => {
    setFavorites((prev: any[]) => prev.filter((f) => f.id !== item.id));
  };


  // ── Chatbot accordion ─────────────────────────────────
  const [expandedChats, setExpandedChats] = useState<string[]>([]);
  const toggleChat = (id: string) =>
    setExpandedChats((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );

  // ── Ayet çoklu seçim ──────────────────────────────────
  const [expandedAyahs, setExpandedAyahs] = useState<Record<string, string[]>>(
    {},
  );

  const toggleAyah = (suraIndex: string, ayahIndex: string) => {
    setExpandedAyahs((prev) => {
      const current = prev[suraIndex] || [];
      return {
        ...prev,
        [suraIndex]: current.includes(ayahIndex)
          ? current.filter((a) => a !== ayahIndex)
          : [...current, ayahIndex],
      };
    });
  };

  const toggleAllAyahs = (suraIndex: string, allAyahs: any[]) => {
    setExpandedAyahs((prev) => {
      const current = prev[suraIndex] || [];
      const allOpen = allAyahs.every((a) =>
        current.includes(String(a.ayahIndex)),
      );
      return {
        ...prev,
        [suraIndex]: allOpen ? [] : allAyahs.map((a) => String(a.ayahIndex)),
      };
    });
  };

  // ── Header ─────────────────────────────────────────────
  const ListHeader = (
    <View>
      {/* Üst bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={router.back} style={styles.backBtn}>
          <IconSymbol
            family="MaterialCommunityIcons"
            name="keyboard-backspace"
            size={24}
            color={theme.text.level3}
          />
        </TouchableOpacity>
        <Text
          allowFontScaling={false}
          style={[styles.pageTitle, { color: theme.text.level1 }]}
        >
          Favoriler
        </Text>
        <IconSymbol
          family="Ionicons"
          name="heart"
          size={20}
          color={theme.accent}
        />
      </View>

      {/* İstatistik kartları */}
      <View style={styles.statsRow}>
        {[
          {
            icon: "book-open-page-variant",
            family: "MaterialCommunityIcons",
            label: "Sure",
            value: stats.suraCount,
            color: theme.accent,
          },
          {
            icon: "list-circle",
            family: "Ionicons",
            label: "Ayet",
            value: stats.ayahCount,
            color: theme.success,
          },
          {
            icon: "chatbubbles",
            family: "Ionicons",
            label: "Sohbet",
            value: stats.aiCount,
            color: theme.warning,
          },
        ].map((s, idx) => (
          <View
            key={idx}
            style={[
              styles.statCard,
              {
                backgroundColor: theme.ui.level2,
                borderColor: theme.ui.level3,
              },
            ]}
          >
            <Text
              allowFontScaling={false}
              style={[styles.statLbl, { color: theme.text.level5 }]}
            >
              {s.label}
            </Text>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
            >
              <Text
                allowFontScaling={false}
                style={[styles.statVal, { color: s.color }]}
              >
                {s.value}
              </Text>

              <IconSymbol
                family={s.family as any}
                name={s.icon as any}
                size={18}
                color={s.color}
              />
            </View>
          </View>
        ))}
      </View>

      {/* Sekme seçici */}
      <View
        style={[
          styles.tabBar,
          { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 },
        ]}
      >
        {(
          [
            {
              key: "ayah",
              label: "Ayetler",
              icon: "book-open-variant",
              family: "MaterialCommunityIcons",
            },
            {
              key: "chatbot",
              label: "Yapay Zeka",
              icon: "chatbubbles",
              family: "Ionicons",
            },
          ] as const
        ).map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[
              styles.tabBtn,
              tab === t.key && { backgroundColor: theme.ui.level3 },
            ]}
            onPress={() => setTab(t.key)}
            activeOpacity={0.7}
          >
            <IconSymbol
              family={t.family as any}
              name={t.icon as any}
              size={15}
              color={tab === t.key ? theme.accent : theme.text.level4}
            />
            <Text
              allowFontScaling={false}
              style={[
                styles.tabLabel,
                {
                  color: tab === t.key ? theme.accent : theme.text.level4,
                  fontWeight: tab === t.key ? "700" : "500",
                },
              ]}
            >
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  // ── Boş Durum ──────────────────────────────────────────
  const EmptyView = (
    <View style={styles.emptyBox}>
      <IconSymbol
        family="Ionicons"
        name="heart-dislike-outline"
        size={52}
        color={theme.ui.level4}
      />
      <Text
        allowFontScaling={false}
        style={[styles.emptyText, { color: theme.text.level5 }]}
      >
        Bu kategoride henüz favori yok.
      </Text>
    </View>
  );

  // ── Öğe Render ─────────────────────────────────────────
  const renderItem = ({ item }: any) => {
    // ── Chatbot kartları (accordion) ──
    if (item.isChatbot) {
      return (
        <View style={styles.aiListWrap}>
          {item.data.map((ci: any) => {
            const chatId = String(ci.id);
            const isOpen = expandedChats.includes(chatId);
            const question = ci.content?.question || "Kaydedilen yapay zeka yanıtı";
            return (
              <View
                key={chatId}
                style={[
                  styles.chatCard,
                  {
                    backgroundColor: theme.ui.level2,
                    borderColor: isOpen
                      ? `${theme.accent}70`
                      : theme.ui.level3,
                    shadowColor: theme.shadow,
                  },
                ]}
              >
                <View style={styles.aiCardTop}>
                  <TouchableOpacity
                    activeOpacity={0.78}
                    onPress={() => toggleChat(chatId)}
                    style={styles.aiCardTitleWrap}
                  >
                    <View
                      style={[
                        styles.aiIconBadge,
                        { backgroundColor: `${theme.accent}18` },
                      ]}
                    >
                      <IconSymbol
                        family="Ionicons"
                        name="sparkles"
                        size={15}
                        color={theme.accent}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        allowFontScaling={false}
                        style={[styles.aiCardTitle, { color: theme.text.level1 }]}
                      >
                        İmam Robo
                      </Text>
                      <Text
                        allowFontScaling={false}
                        style={[styles.aiCardSub, { color: theme.text.level5 }]}
                      >
                        Favori yapay zeka cevabı
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => removeChatbot(ci)}
                    activeOpacity={0.78}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    style={[
                      styles.aiDeleteButton,
                      { backgroundColor: `${theme.error}16` },
                    ]}
                  >
                    <IconSymbol
                      family="Feather"
                      name="trash-2"
                      size={15}
                      color={theme.error}
                    />
                  </TouchableOpacity>
                </View>

                {/* Ayet alıntıları — birden fazla olabilir */}
                {ci.content?.ayahContexts && ci.content.ayahContexts.length > 0 && (
                  <View style={styles.favAyahQuotesWrap}>
                    {ci.content.ayahContexts.map((ayah: AyahInfo) => (
                      <View
                        key={`${ayah.suraIndex}-${ayah.ayahIndex}`}
                        style={[styles.favAyahQuote, {
                          backgroundColor: theme.brand.purple + "0d",
                          borderColor: theme.brand.purple + "30",
                        }]}
                      >
                        <View style={[styles.favAyahQuoteBar, { backgroundColor: theme.brand.purple }]} />
                        <View style={styles.favAyahQuoteBody}>
                          <View style={styles.favAyahQuoteHeader}>
                            <IconSymbol family="Ionicons" name="book-outline" size={9} color={theme.brand.purple} />
                            <Text allowFontScaling={false} numberOfLines={1} style={[styles.favAyahQuoteLabel, { color: theme.brand.purple }]}>
                              {ayah.suraName
                                ? `${ayah.suraName} · ${ayah.ayahIndex}. Ayet`
                                : `${ayah.suraIndex}:${ayah.ayahIndex}`}
                            </Text>
                          </View>
                          <Text allowFontScaling={false} numberOfLines={2} style={[styles.favAyahQuoteArabic, { color: theme.text.level1 }]}>
                            {ayah.arabicText}
                          </Text>
                          {ayah.translation && (
                            <Text allowFontScaling={false} numberOfLines={1} style={[styles.favAyahQuoteMeal, { color: theme.text.level4 }]}>
                              {ayah.translation}
                            </Text>
                          )}
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                {/* Hadis alıntıları */}
                {ci.content?.hadithContexts && ci.content.hadithContexts.length > 0 && (
                  <View style={styles.favAyahQuotesWrap}>
                    {ci.content.hadithContexts.map((hadith: HadithInfo, idx: number) => (
                      <View
                        key={`hadith-${hadith.source}-${idx}`}
                        style={[styles.favAyahQuote, {
                          backgroundColor: "#f59e0b0d",
                          borderColor: "#f59e0b30",
                        }]}
                      >
                        <View style={[styles.favAyahQuoteBar, { backgroundColor: "#f59e0b" }]} />
                        <View style={styles.favAyahQuoteBody}>
                          <View style={styles.favAyahQuoteHeader}>
                            <IconSymbol family="Ionicons" name="chatbubble-ellipses-outline" size={9} color="#f59e0b" />
                            <Text allowFontScaling={false} numberOfLines={1} style={[styles.favAyahQuoteLabel, { color: "#f59e0b" }]}>
                              {hadith.category} · {hadith.source}
                            </Text>
                          </View>
                          <Text allowFontScaling={false} numberOfLines={2} style={[styles.favAyahQuoteArabic, { fontSize: 12, lineHeight: 18, color: theme.text.level1, textAlign: "left" }]}>
                            "{hadith.text}"
                          </Text>
                          <Text allowFontScaling={false} numberOfLines={1} style={[styles.favAyahQuoteMeal, { color: theme.text.level4, textAlign: "left" }]}>
                            — {hadith.rumor}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => toggleChat(chatId)}
                >
                  <View
                    style={[
                      styles.questionBox,
                      {
                        backgroundColor: isOpen
                          ? `${theme.accent}10`
                          : theme.ui.level3,
                        borderColor: isOpen ? `${theme.accent}44` : theme.ui.level4,
                      },
                    ]}
                  >
                    <View style={styles.questionHeaderRow}>
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.questionLabel,
                          { color: theme.accent },
                        ]}
                      >
                        Soru
                      </Text>
                      <IconSymbol
                        family="Ionicons"
                        name={isOpen ? "chevron-up" : "chevron-down"}
                        size={14}
                        color={isOpen ? theme.accent : theme.text.level5}
                      />
                    </View>
                    <Text
                      allowFontScaling={false}
                      numberOfLines={isOpen ? undefined : 2}
                      style={[
                        styles.questionText,
                        { color: theme.text.level2 },
                      ]}
                    >
                      {question}
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => toggleChat(chatId)}
                  activeOpacity={0.7}
                  style={[
                    styles.chatToggleRow,
                    {
                      backgroundColor: isOpen
                        ? `${theme.accent}18`
                        : theme.ui.level3,
                      borderColor: isOpen ? `${theme.accent}44` : theme.ui.level4,
                    },
                  ]}
                >
                  <IconSymbol
                    family="MaterialCommunityIcons"
                    name={isOpen ? "message-text" : "message-text-outline"}
                    size={15}
                    color={isOpen ? theme.accent : theme.text.level4}
                  />
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.chatToggleText,
                      { color: isOpen ? theme.accent : theme.text.level4 },
                    ]}
                  >
                    {isOpen ? "Cevabı Gizle" : "Cevabı Göster"}
                  </Text>
                  <IconSymbol
                    family="Ionicons"
                    name={isOpen ? "chevron-up" : "chevron-down"}
                    size={14}
                    color={isOpen ? theme.accent : theme.text.level4}
                  />
                </TouchableOpacity>

                {isOpen && (
                  <View
                    style={[
                      styles.chatAnswerWrap,
                      {
                        backgroundColor: theme.ui.level1,
                        borderColor: theme.ui.level3,
                      },
                    ]}
                  >
                    {ci.content?.aiResponse ? (
                      <AIResponseRenderer data={ci.content.aiResponse} />
                    ) : (
                      <Markdown
                        style={{
                          body: {
                            color: theme.text.level2,
                            fontSize: 14,
                            lineHeight: 22,
                          },
                          heading1: {
                            color: theme.accent,
                            marginTop: 8,
                            marginBottom: 4,
                            fontSize: 16,
                          },
                          heading2: {
                            color: theme.accent,
                            marginTop: 8,
                            marginBottom: 4,
                            fontSize: 15,
                          },
                          strong: { color: theme.accent, fontWeight: "bold" },
                          code_inline: {
                            backgroundColor: theme.ui.level3,
                            color: theme.accent,
                            padding: 3,
                            borderRadius: 4,
                          },
                          paragraph: { marginBottom: 8 },
                        }}
                      >
                        {ci.content?.text}
                      </Markdown>
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      );
    }

    // ── Ayet accordion ──
    if (!item.isChatbot && tab === "ayah") {
      const suraKey = String(item.suraIndex);
      const sura = suraList[item.suraIndex - 1];
      const openAyahs = expandedAyahs[suraKey] || [];
      const allOpen = item.data.every((a: any) =>
        openAyahs.includes(String(a.ayahIndex)),
      );

      return (
        <View style={styles.accordionWrap}>
          <View
            style={[
              {
                backgroundColor: theme.ui.level3,
                borderRadius: 20,
                overflow: "hidden",
              },
            ]}
          >
            {/* ── Sura başlık + ayet chip'leri ── */}
            <View
              style={[
                styles.accordionHeader,
                {
                  backgroundColor: theme.ui.level2,
                  borderColor: theme.ui.level3,
                },
              ]}
            >
              {/* Sol: numara badge + isim */}
              <View
                style={[
                  styles.suraNumBadge,
                  { backgroundColor: `${theme.accent}18` },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.suraNumText, { color: theme.accent }]}
                >
                  {item.suraIndex}
                </Text>
              </View>

              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text
                  allowFontScaling={false}
                  style={[styles.suraName, { color: theme.text.level1 }]}
                >
                  {sura?.turkishName}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.suraSubtitle, { color: theme.text.level5 }]}
                >
                  {item.data.length} ayet favorilendi
                </Text>
              </View>

              {/* Tümünü aç/kapat */}
              <TouchableOpacity
                onPress={() => toggleAllAyahs(suraKey, item.data)}
                style={[
                  styles.toggleAllBtn,
                  {
                    backgroundColor: allOpen
                      ? `${theme.accent}22`
                      : theme.ui.level3,
                  },
                ]}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <IconSymbol
                  family="Ionicons"
                  name={allOpen ? "contract" : "expand"}
                  size={14}
                  color={allOpen ? theme.accent : theme.text.level4}
                />
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.toggleAllText,
                    { color: allOpen ? theme.accent : theme.text.level4 },
                  ]}
                >
                  {allOpen ? "Kapat" : "Tümü"}
                </Text>
              </TouchableOpacity>
            </View>

            {/* ── Ayet numarası chip'leri (yatay scroll) ── */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {item.data.map((a: any) => {
                const ayahKey = String(a.ayahIndex);
                const isOpen = openAyahs.includes(ayahKey);
                return (
                  <TouchableOpacity
                    key={ayahKey}
                    activeOpacity={0.7}
                    onPress={() => toggleAyah(suraKey, ayahKey)}
                    style={[
                      styles.ayahChip,
                      isOpen
                        ? { backgroundColor: theme.accent }
                        : {
                            backgroundColor: theme.ui.level5,
                            borderColor: theme.ui.level5,
                          },
                    ]}
                  >
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.ayahChipText,
                        { color: isOpen ? "#fff" : theme.text.level3 },
                      ]}
                    >
                      {a.ayahIndex}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
          {/* ── Açık ayet kartları (dikey) ── */}
          {openAyahs.length > 0 && (
            <View style={styles.ayahCardsWrap}>
              {item.data
                .filter((a: any) => openAyahs.includes(String(a.ayahIndex)))
                .map((c: any) => (
                  <View
                    key={c.ayahIndex}
                    style={[
                      styles.ayahCard,
                      {
                        backgroundColor: theme.ui.level2,
                        borderColor: theme.ui.level3,
                      },
                    ]}
                  >
                    {/* Kart başlık */}
                    <View style={styles.ayahCardHeader}>
                      <TouchableOpacity
                        onPress={() =>
                          router.push({
                            pathname: "../Quran/Sura/Sura",
                            params: { index: c?.suraIndex?.toString() },
                          })
                        }
                        style={[
                          styles.badge,
                          { backgroundColor: `${theme.accent}18` },
                        ]}
                      >
                        <IconSymbol
                          family="Ionicons"
                          name="book-outline"
                          size={11}
                          color={theme.accent}
                        />
                        <Text
                          allowFontScaling={false}
                          style={[styles.badgeText, { color: theme.accent }]}
                        >
                          {c?.suraIndex}. Sure · {c?.ayahIndex}. Ayet
                        </Text>
                      </TouchableOpacity>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                        <TouchableOpacity
                          onPress={() =>
                            setAiAyah({
                              arabicText: c?.arabicText,
                              translation: c?.translation,
                              suraIndex: String(c?.suraIndex),
                              ayahIndex: String(c?.ayahIndex),
                              suraName: suraList[Number(c?.suraIndex) - 1]?.turkishName,
                            })
                          }
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          <IconSymbol
                            family="Ionicons"
                            name="sparkles"
                            size={16}
                            color={theme.brand.purple}
                          />
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => removeAyah(item.suraIndex, c)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          <IconSymbol
                            family="Ionicons"
                            name="heart"
                            size={16}
                            color={theme.error}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Arapça */}
                    <Text
                      allowFontScaling={false}
                      style={[styles.arabicText, { color: theme.text.level1 }]}
                    >
                      {c?.arabicText}
                    </Text>

                    {/* Meal */}
                    {c?.translation && (
                      <View
                        style={[
                          styles.translationBox,
                          { borderTopColor: theme.ui.level3 },
                        ]}
                      >
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.translationText,
                            { color: theme.text.level4 },
                          ]}
                        >
                          {c.translation}
                        </Text>
                      </View>
                    )}
                  </View>
                ))}
            </View>
          )}
        </View>
      );
    }

    return null;
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      <RamadanPattern opacity={0.25} />
      <AssistantSheet
        visible={!!aiAyah}
        onClose={() => setAiAyah(null)}
        ayahContext={aiAyah}
      />
      <FlatList
        data={displayData as any[]}
        keyExtractor={(item) => (item as any).id.toString()}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={EmptyView}
        renderItem={renderItem}
        removeClippedSubviews
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={5}
      />
    </SafeAreaView>
  );
};

export default Favorites;

const styles = StyleSheet.create({
  listContent: { paddingBottom: 50 },

  // Üst bar
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 18,
  },
  backBtn: { padding: 4 },
  pageTitle: { fontSize: 20, fontWeight: "700", letterSpacing: 0.3 },

  // İstatistikler
  statsRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 14,
  },
  statCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    gap: 3,
  },
  statVal: { fontSize: 18, fontWeight: "800" },
  statLbl: { fontSize: 10, fontWeight: "500" },

  // Sekme
  tabBar: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: 13,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
  },
  tabLabel: { fontSize: 13 },

  // Accordion (ayetler)
  accordionWrap: { marginBottom: 10, marginHorizontal: 16 },
  accordionHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 13,
    borderRadius: 20,
    borderWidth: 1,
  },
  suraNumBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  suraNumText: { fontSize: 14, fontWeight: "700" },
  suraName: { fontSize: 15, fontWeight: "700" },
  suraSubtitle: { fontSize: 11, marginTop: 1 },
  suraSubtitle2: { fontSize: 12, marginTop: 1 },
  countPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  countPillText: { fontSize: 12, fontWeight: "700" },

  // Ayet kartı
  ayahCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  ayahCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  arabicText: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "right",
    lineHeight: 38,
    marginBottom: 10,
  },
  translationBox: {
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 2,
  },
  translationText: { fontSize: 13, lineHeight: 20 },

  // Yapay zeka kartı
  aiListWrap: {
    gap: 12,
    paddingHorizontal: 16,
  },
  chatCard: {
    padding: 12,
    borderRadius: 20,
    borderWidth: 1,
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  aiCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    gap: 10,
  },
  aiCardTitleWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  aiIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  aiCardTitle: {
    fontSize: 15,
    fontWeight: "800",
  },
  aiCardSub: {
    fontSize: 11,
    fontWeight: "600",
    marginTop: 1,
  },
  aiDeleteButton: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  questionBox: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  questionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  questionLabel: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  questionText: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
  chatToggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 10,
    marginTop: 12,
    borderWidth: 1,
    borderRadius: 14,
  },
  chatToggleText: { fontSize: 12, fontWeight: "800" },
  chatAnswerWrap: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 12,
    marginTop: 12,
    overflow: "hidden",
  },

  // Ortak
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  badgeText: { fontSize: 12, fontWeight: "700" },

  // Tümünü aç/kapat butonu
  toggleAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  toggleAllText: { fontSize: 11, fontWeight: "600" },

  // Ayet chip satırı
  chipRow: {
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    alignItems: "center",
  },
  ayahChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  ayahChipText: { fontSize: 13, fontWeight: "700" },

  // Açık ayet kartları wrapper
  ayahCardsWrap: { gap: 8, marginTop: 6 },

  // Boş durum
  emptyBox: { alignItems: "center", marginTop: 60, gap: 12 },
  emptyText: { fontSize: 14, textAlign: "center" },

  // Chatbot kartında ayet alıntıları
  favAyahQuotesWrap: {
    gap: 6,
    marginBottom: 10,
  },
  favAyahQuote: {
    flexDirection: "row",
    borderRadius: 10,
    borderWidth: 1,
    overflow: "hidden",
  },
  favAyahQuoteBar: {
    width: 3,
  },
  favAyahQuoteBody: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 2,
  },
  favAyahQuoteHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 3,
  },
  favAyahQuoteLabel: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    flex: 1,
  },
  favAyahQuoteArabic: {
    fontSize: 14,
    fontWeight: "700",
    textAlign: "right",
    lineHeight: 22,
  },
  favAyahQuoteMeal: {
    fontSize: 10,
    lineHeight: 14,
    marginTop: 1,
  },
});
