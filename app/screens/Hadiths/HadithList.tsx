import AssistantSheet, { HadithInfo } from "@/components/AssistantSheet";
import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import { useTheme } from "@/hooks/useTheme";
import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useUserContent } from "../../../context/UserContentContext";
import dailyHadithsData from "./json/dailyHadiths.json";

type HadithItem = {
  id: number;
  category: string;
  rumor: string;
  source: string;
  hadith_text: string;
  explanation?: string;
};

type SourceFilter = {
  label: string;
  count: number;
};

const hadithList = dailyHadithsData as HadithItem[];
const ALL_SOURCES = "Tümü";

const normalizeText = (value?: string | number | null) => {
  if (value === null || value === undefined) return "";

  return String(value)
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/['’`´]/g, "")
    .replace(/[^\w\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const getSourceFamily = (source: string) => source.split(",")[0]?.trim() || source;

const buildCopyText = (hadith: HadithItem) =>
  [
    hadith.hadith_text ? `"${hadith.hadith_text}"` : "",
    hadith.source ? `Kaynak: ${hadith.source}` : "",
    hadith.rumor ? `Rivayet: ${hadith.rumor}` : "",
    hadith.explanation ? `\n${hadith.explanation}` : "",
  ]
    .filter(Boolean)
    .join("\n");

const toHadithContext = (hadith: HadithItem): HadithInfo => ({
  text: hadith.hadith_text,
  source: hadith.source,
  rumor: hadith.rumor,
  category: hadith.category,
  id: hadith.id,
});

const HadithList = () => {
  const theme = useTheme();
  const { favorites, setFavorites } = useUserContent();
  const { targetId } = useLocalSearchParams<{ targetId?: string }>();
  const targetHadithId = Number(targetId);
  const hasTargetHadith = Number.isInteger(targetHadithId) && targetHadithId > 0;
  const listRef = useRef<FlatList<HadithItem>>(null);
  const [search, setSearch] = useState("");
  const [selectedSource, setSelectedSource] = useState(ALL_SOURCES);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiHadith, setAiHadith] = useState<HadithInfo | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const sourceFilters = useMemo<SourceFilter[]>(() => {
    const counts = hadithList.reduce<Record<string, number>>((acc, item) => {
      const source = getSourceFamily(item.source);
      acc[source] = (acc[source] ?? 0) + 1;
      return acc;
    }, {});

    return [
      { label: ALL_SOURCES, count: hadithList.length },
      ...Object.entries(counts)
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "tr")),
    ];
  }, []);

  const filteredHadiths = useMemo(() => {
    const query = normalizeText(search);
    const sourceFilter = selectedSource === ALL_SOURCES ? "" : selectedSource;

    return hadithList.filter((item) => {
      const matchesSource =
        !sourceFilter || getSourceFamily(item.source) === sourceFilter;

      if (!matchesSource) return false;
      if (!query) return true;

      const searchable = [
        item.id,
        item.hadith_text,
        item.explanation,
        item.rumor,
        item.source,
        item.category,
        getSourceFamily(item.source),
      ]
        .map(normalizeText)
        .join(" ");

      return searchable.includes(query);
    });
  }, [search, selectedSource]);

  const targetHadith = useMemo(
    () => hadithList.find((item) => item.id === targetHadithId),
    [targetHadithId],
  );

  useEffect(() => {
    if (!hasTargetHadith || search.trim() || selectedSource !== ALL_SOURCES) {
      return;
    }

    const targetIndex = filteredHadiths.findIndex(
      (item) => item.id === targetHadithId,
    );
    if (targetIndex < 0) return;

    const timer = setTimeout(() => {
      listRef.current?.scrollToIndex({
        index: targetIndex,
        animated: true,
        viewPosition: 0.18,
      });
    }, 450);

    return () => clearTimeout(timer);
  }, [filteredHadiths, hasTargetHadith, search, selectedSource, targetHadithId]);

  const clearSearch = () => {
    setSearch("");
    setSelectedSource(ALL_SOURCES);
  };

  const handleCopy = async (hadith: HadithItem) => {
    const textToCopy = buildCopyText(hadith);
    if (!textToCopy) return;

    try {
      await Clipboard.setStringAsync(textToCopy);
      setCopiedId(hadith.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch (error) {
      console.error("Hadis kopyalama hatası:", error);
    }
  };

  const handleAskAi = (hadith: HadithItem) => {
    setAiHadith(toHadithContext(hadith));
    setAiOpen(true);
  };

  const isHadithFavorited = (hadithId: number) =>
    favorites.some(
      (f) => f.item_type === "hadith" && String(f.item_id) === String(hadithId),
    );

  const toggleHadithFavorite = (item: HadithItem) => {
    const isFav = isHadithFavorited(item.id);
    if (isFav) {
      setFavorites((prev: any[]) =>
        prev.filter(
          (f) =>
            !(
              f.item_type === "hadith" &&
              String(f.item_id) === String(item.id)
            ),
        ),
      );
    } else {
      const newFav = {
        id: `hadith-${item.id}-${Date.now()}`,
        item_type: "hadith",
        item_id: String(item.id),
        content: {
          id: item.id,
          hadith_text: item.hadith_text,
          source: item.source,
          rumor: item.rumor,
          category: item.category,
          explanation: item.explanation ?? "",
        },
      };
      setFavorites((prev: any[]) => [newFav, ...prev]);
    }
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const nextVisible = event.nativeEvent.contentOffset.y > 420;
    if (nextVisible !== showScrollTop) {
      setShowScrollTop(nextVisible);
    }
  };

  const renderHadith = ({ item }: { item: HadithItem }) => {
    const highlighted = hasTargetHadith && item.id === targetHadithId;
    const sourceFamily = getSourceFamily(item.source);

    return (
      <View
        style={[
          styles.card,
          {
            backgroundColor: highlighted
              ? `${theme.accent}14`
              : theme.ui.level2,
            borderColor: highlighted ? theme.accent : theme.ui.level4,
          },
        ]}
      >
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleBlock}>
            <View
              style={[
                styles.idBadge,
                { backgroundColor: `${theme.brand.gold}24` },
              ]}
            >
              <Text
                allowFontScaling={false}
                style={[styles.idText, { color: theme.brand.gold }]}
              >
                {item.id}
              </Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                style={[styles.sourceTitle, { color: theme.text.level1 }]}
              >
                {sourceFamily}
              </Text>
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                style={[styles.sourceSub, { color: theme.text.level4 }]}
              >
                {item.source}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.categoryBadge,
              {
                backgroundColor: `${theme.brand.cyan}20`,
                borderColor: `${theme.brand.cyan}66`,
              },
            ]}
          >
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={[styles.categoryText, { color: theme.brand.cyan }]}
            >
              {item.category}
            </Text>
          </View>
        </View>

        <Text
          allowFontScaling={false}
          style={[styles.hadithText, { color: theme.brand.emerald }]}
        >
          {`"${item.hadith_text}"`}
        </Text>

        {!!item.explanation && (
          <Text
            allowFontScaling={false}
            style={[styles.explanation, { color: theme.text.level2 }]}
          >
            {item.explanation}
          </Text>
        )}

        <View style={styles.metaRow}>
          <View
            style={[
              styles.metaPill,
              { backgroundColor: `${theme.secondaryAccent}24` },
            ]}
          >
            <Text
              allowFontScaling={false}
              style={[styles.metaLabel, { color: theme.accent }]}
            >
              Rivayet
            </Text>
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={[styles.metaValue, { color: theme.text.level1 }]}
            >
              {item.rumor}
            </Text>
          </View>
          <View
            style={[
              styles.metaPill,
              { backgroundColor: `${theme.brand.purple}22` },
            ]}
          >
            <Text
              allowFontScaling={false}
              style={[styles.metaLabel, { color: theme.brand.purple }]}
            >
              Kaynak
            </Text>
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={[styles.metaValue, { color: theme.text.level1 }]}
            >
              {item.source}
            </Text>
          </View>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => handleAskAi(item)}
            style={[
              styles.actionButton,
              {
                backgroundColor: `${theme.accent}18`,
                borderColor: `${theme.accent}40`,
              },
            ]}
          >
            <IconSymbol
              family="Ionicons"
              name="sparkles"
              size={14}
              color={theme.accent}
            />
            <Text
              allowFontScaling={false}
              style={[styles.actionText, { color: theme.accent }]}
            >
              {"AI'ye sor"}
            </Text>
          </TouchableOpacity>

          {/* Favori kalp butonu */}
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => toggleHadithFavorite(item)}
            style={[
              styles.actionButton,
              {
                backgroundColor: isHadithFavorited(item.id)
                  ? `${theme.error}18`
                  : theme.ui.level3,
                borderColor: isHadithFavorited(item.id)
                  ? `${theme.error}50`
                  : theme.ui.level4,
              },
            ]}
          >
            <IconSymbol
              family="Ionicons"
              name={isHadithFavorited(item.id) ? "heart" : "heart-outline"}
              size={14}
              color={isHadithFavorited(item.id) ? theme.error : theme.text.level3}
            />
            <Text
              allowFontScaling={false}
              style={[
                styles.actionText,
                {
                  color: isHadithFavorited(item.id)
                    ? theme.error
                    : theme.text.level3,
                },
              ]}
            >
              {isHadithFavorited(item.id) ? "Favoride" : "Favori"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => handleCopy(item)}
            style={[
              styles.actionButton,
              {
                backgroundColor:
                  copiedId === item.id ? `${theme.success}18` : theme.ui.level3,
                borderColor:
                  copiedId === item.id ? `${theme.success}50` : theme.ui.level4,
              },
            ]}
          >
            <IconSymbol
              family="Ionicons"
              name={copiedId === item.id ? "checkmark" : "copy-outline"}
              size={14}
              color={copiedId === item.id ? theme.success : theme.text.level3}
            />
            <Text
              allowFontScaling={false}
              style={[
                styles.actionText,
                {
                  color:
                    copiedId === item.id ? theme.success : theme.text.level3,
                },
              ]}
            >
              {copiedId === item.id ? "Kopyalandı" : "Kopyala"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      <RamadanPattern opacity={0.25} />
      <SafeAreaView style={styles.safeArea}>
        <View
          style={[
            styles.header,
            {
              backgroundColor: `${theme.ui.level2}E8`,
              borderColor: theme.ui.level3,
            },
          ]}
        >
          <View style={styles.headerTop}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={router.back}
              style={[
                styles.headerIconButton,
                { backgroundColor: theme.ui.level3 },
              ]}
            >
              <IconSymbol
                family="MaterialCommunityIcons"
                name="keyboard-backspace"
                size={24}
                color={theme.text.level2}
              />
            </TouchableOpacity>

            <View style={styles.headerTitleBlock}>
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                style={[styles.title, { color: theme.text.level1 }]}
              >
                Hadis Kütüphanesi
              </Text>
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                style={[styles.subtitle, { color: theme.text.level4 }]}
              >
                {hadithList.length} hadis · kaynak ve metin içinde ara
              </Text>
            </View>

            <View
              style={[
                styles.headerIconButton,
                { backgroundColor: `${theme.brand.gold}18` },
              ]}
            >
              <IconSymbol
                family="Ionicons"
                name="book-outline"
                size={20}
                color={theme.brand.gold}
              />
            </View>
          </View>

          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: theme.ui.level3,
                borderColor: search ? `${theme.accent}70` : theme.ui.level4,
              },
            ]}
          >
            <IconSymbol
              family="Ionicons"
              name="search-outline"
              size={17}
              color={theme.text.level4}
            />
            <TextInput
              allowFontScaling={false}
              value={search}
              onChangeText={setSearch}
              placeholder="Hadis metni, açıklama, ravi veya kaynak ara..."
              placeholderTextColor={theme.text.level5}
              style={[styles.searchInput, { color: theme.text.level1 }]}
            />
            {!!search && (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => setSearch("")}
              >
                <IconSymbol
                  family="Ionicons"
                  name="close-circle"
                  size={17}
                  color={theme.text.level4}
                />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.summaryRow}>
            <View
              style={[
                styles.summaryPill,
                { backgroundColor: `${theme.success}16` },
              ]}
            >
              <IconSymbol
                family="Ionicons"
                name="checkmark-circle-outline"
                size={13}
                color={theme.success}
              />
              <Text
                allowFontScaling={false}
                style={[styles.summaryText, { color: theme.success }]}
              >
                {filteredHadiths.length} sonuç
              </Text>
            </View>
            {targetHadith ? (
              <View
                style={[
                  styles.summaryPill,
                  { backgroundColor: `${theme.accent}16` },
                ]}
              >
                <IconSymbol
                  family="Ionicons"
                  name="locate-outline"
                  size={13}
                  color={theme.accent}
                />
                <Text
                  allowFontScaling={false}
                  numberOfLines={1}
                  style={[styles.summaryText, { color: theme.accent }]}
                >
                  Ana ekrandaki hadis: #{targetHadith.id}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterStrip}
          contentContainerStyle={styles.filterContent}
        >
          {sourceFilters.map((source) => {
            const selected = selectedSource === source.label;
            return (
              <TouchableOpacity
                key={source.label}
                activeOpacity={0.76}
                onPress={() => setSelectedSource(source.label)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: selected
                      ? `${theme.accent}18`
                      : theme.ui.level2,
                    borderColor: selected ? theme.accent : theme.ui.level3,
                  },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.filterText,
                    { color: selected ? theme.accent : theme.text.level3 },
                  ]}
                >
                  {source.label}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.filterCount,
                    { color: selected ? theme.accent : theme.text.level5 },
                  ]}
                >
                  {source.count}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <FlatList
          ref={listRef}
          data={filteredHadiths}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderHadith}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          onScrollToIndexFailed={(info) => {
            listRef.current?.scrollToOffset({
              offset: Math.max(0, info.averageItemLength * info.index - 80),
              animated: true,
            });
          }}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View
                style={[
                  styles.emptyIcon,
                  { backgroundColor: theme.ui.level2 },
                ]}
              >
                <IconSymbol
                  family="MaterialCommunityIcons"
                  name="book-search-outline"
                  size={28}
                  color={theme.text.level5}
                />
              </View>
              <Text
                allowFontScaling={false}
                style={[styles.emptyTitle, { color: theme.text.level2 }]}
              >
                Eşleşen hadis bulunamadı
              </Text>
              <Text
                allowFontScaling={false}
                style={[styles.emptySub, { color: theme.text.level5 }]}
              >
                Arama metnini veya kaynak filtresini değiştir.
              </Text>
              <TouchableOpacity
                activeOpacity={0.78}
                onPress={clearSearch}
                style={[
                  styles.emptyButton,
                  {
                    backgroundColor: `${theme.accent}18`,
                    borderColor: theme.accent,
                  },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.emptyButtonText, { color: theme.accent }]}
                >
                  Filtreleri temizle
                </Text>
              </TouchableOpacity>
            </View>
          }
        />

        {showScrollTop && (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() =>
              listRef.current?.scrollToOffset({ offset: 0, animated: true })
            }
            style={[
              styles.scrollTopButton,
              {
                backgroundColor: theme.ui.level2,
                borderColor: theme.ui.level4,
              },
            ]}
          >
            <IconSymbol
              family="Ionicons"
              name="arrow-up"
              size={18}
              color={theme.accent}
            />
          </TouchableOpacity>
        )}
      </SafeAreaView>

      <AssistantSheet
        visible={aiOpen}
        onClose={() => {
          setAiOpen(false);
          setAiHadith(null);
        }}
        hadithContext={aiHadith}
      />
    </View>
  );
};

export default HadithList;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    borderWidth: 1,
    gap: 12,
    marginBottom: 8,
    paddingBottom: 14,
    paddingHorizontal: 15,
    paddingTop: 10,
  },
  headerTop: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  headerIconButton: {
    alignItems: "center",
    borderRadius: 14,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  headerTitleBlock: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 22,
    fontWeight: "900",
  },
  subtitle: {
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },
  searchBox: {
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 46,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    paddingVertical: 8,
  },
  summaryRow: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  summaryPill: {
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    gap: 5,
    minHeight: 28,
    paddingHorizontal: 9,
  },
  summaryText: {
    fontSize: 11,
    fontWeight: "800",
  },
  filterStrip: {
    flexGrow: 0,
    marginBottom: 2,
    minHeight: 46,
  },
  filterContent: {
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 15,
  },
  filterChip: {
    alignItems: "center",
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    minHeight: 34,
    paddingHorizontal: 12,
  },
  filterText: {
    fontSize: 12,
    fontWeight: "800",
  },
  filterCount: {
    fontSize: 11,
    fontWeight: "900",
  },
  listContent: {
    gap: 10,
    paddingBottom: 116,
    paddingHorizontal: 15,
    paddingTop: 8,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    elevation: 3,
    gap: 10,
    padding: 13,
  },
  cardHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 10,
    justifyContent: "space-between",
  },
  cardTitleBlock: {
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    gap: 10,
    minWidth: 0,
  },
  idBadge: {
    alignItems: "center",
    borderRadius: 13,
    height: 38,
    justifyContent: "center",
    width: 38,
  },
  idText: {
    fontSize: 16,
    fontWeight: "900",
  },
  sourceTitle: {
    fontSize: 15,
    fontWeight: "900",
  },
  sourceSub: {
    fontSize: 11,
    fontWeight: "700",
    marginTop: 2,
  },
  categoryBadge: {
    borderRadius: 15,
    borderWidth: 1,
    flexShrink: 0,
    maxWidth: 82,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: "900",
  },
  hadithText: {
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 22,
  },
  explanation: {
    fontSize: 13,
    fontStyle: "italic",
    fontWeight: "500",
    lineHeight: 19,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  metaPill: {
    borderRadius: 12,
    flexBasis: 132,
    flexGrow: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: "800",
    marginBottom: 2,
  },
  metaValue: {
    fontSize: 12,
    fontWeight: "700",
  },
  actionRow: {
    flexDirection: "row",
    gap: 6,
    justifyContent: "flex-end",
    flexWrap: "wrap",
  },
  actionButton: {
    alignItems: "center",
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: "row",
    gap: 4,
    justifyContent: "center",
    minHeight: 28,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  actionText: {
    fontSize: 12,
    fontWeight: "900",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
    paddingTop: 80,
  },
  emptyIcon: {
    alignItems: "center",
    borderRadius: 22,
    height: 58,
    justifyContent: "center",
    marginBottom: 14,
    width: 58,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "900",
  },
  emptySub: {
    fontSize: 12,
    fontWeight: "600",
    marginTop: 6,
    textAlign: "center",
  },
  emptyButton: {
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  emptyButtonText: {
    fontSize: 12,
    fontWeight: "900",
  },
  scrollTopButton: {
    alignItems: "center",
    borderRadius: 18,
    borderWidth: 1,
    bottom: 24,
    elevation: 5,
    height: 44,
    justifyContent: "center",
    position: "absolute",
    right: 18,
    width: 44,
  },
});
