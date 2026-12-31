import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import { useTheme } from "@/hooks/useTheme";
import { StoryDraft, StoryDraftService } from "@/services/StoryDraftService";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Image,
  ImageBackground,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { SHARE_IMAGES } from "@/components/shareStory/constants";

const { width } = Dimensions.get("window");
const COLUMN_COUNT = 3;
const GRID_SPACING = 12;
const ITEM_WIDTH =
  (width - 32 - GRID_SPACING * (COLUMN_COUNT - 1)) / COLUMN_COUNT;

const RATIOS = [
  { id: "story", ratio: 9 / 16 },
  { id: "square", ratio: 1 },
  { id: "wide", ratio: 16 / 9 },
  { id: "classic", ratio: 4 / 3 },
];

const hexWithAlpha = (hex: string, opacity: number) => {
  const alpha = Math.round(Math.max(0, Math.min(1, opacity)) * 255)
    .toString(16)
    .padStart(2, "0");
  return `${hex}${alpha}`;
};

const getDraftRatio = (ratioId: string) =>
  RATIOS.find((ratio) => ratio.id === ratioId)?.ratio ?? RATIOS[0].ratio;

const getDraftPreviewRadius = (draft: StoryDraft) => {
  const scale = ITEM_WIDTH / 390;
  const rawRadius = draft.backgroundBorderRadius ?? 12;
  if (rawRadius <= 0) return 0;
  return Math.max(2, Math.min(24, rawRadius * scale));
};

const getFontStyle = (preset: string) => {
  switch (preset) {
    case "classic":
      return { fontFamily: "serif", fontWeight: "700" as const };
    case "strong":
      return { fontWeight: "900" as const };
    case "typewriter":
      return { fontFamily: "monospace", fontWeight: "600" as const };
    case "elegant":
      return {
        fontFamily: "serif",
        fontStyle: "italic" as const,
        fontWeight: "500" as const,
      };
    default:
      return { fontWeight: "700" as const };
  }
};

const getTextFormatStyle = (
  bold?: boolean,
  italic?: boolean,
  underline?: boolean,
) => ({
  fontWeight: bold ? ("bold" as const) : undefined,
  fontStyle: italic ? ("italic" as const) : undefined,
  textDecorationLine: underline ? ("underline" as const) : undefined,
});

const DraftPreview = ({
  draft,
  imageSource,
}: {
  draft: StoryDraft;
  imageSource: any;
}) => {
  const ratio = getDraftRatio(draft.ratioId);
  const previewHeight = ITEM_WIDTH / ratio;
  const scale = ITEM_WIDTH / 390;
  const previewRadius = getDraftPreviewRadius(draft);

  if (draft.thumbnailUri) {
    return (
      <Image
        source={{ uri: draft.thumbnailUri }}
        style={[
          styles.thumbnail,
          { height: previewHeight, borderRadius: previewRadius },
        ]}
        resizeMode="cover"
      />
    );
  }

  const watermarkPosition = {
    "top-left": { top: 5, left: 5 },
    "top-right": { top: 5, right: 5 },
    "bottom-left": { bottom: 5, left: 5 },
    "bottom-right": { bottom: 5, right: 5 },
  }[draft.watermarkPosition];

  return (
    <ImageBackground
      source={imageSource}
      resizeMode="cover"
      blurRadius={draft.backgroundBlur}
      imageStyle={{ borderRadius: previewRadius }}
      style={[
        styles.thumbnail,
        { height: previewHeight, borderRadius: previewRadius },
      ]}
    >
      <View
        pointerEvents="none"
        style={[
          styles.previewScrim,
          { backgroundColor: `rgba(0,0,0,${draft.scrimOpacity})` },
        ]}
      />
      {draft.blocks.map((block) => {
        const blockStyle = block.style;
        const isQuote = block.type === "quote";
        const isHadith = block.type === "hadith";
        const hadithList = block.hadith
          ? [block.hadith]
          : Array.isArray((block as { hadiths?: { text: string }[] }).hadiths)
            ? (block as { hadiths?: { text: string }[] }).hadiths!
            : [];
        const ayahReference =
          block.ayahs.length === 1
            ? `${block.ayahs[0].suraName} ${block.ayahs[0].ayahIndex}`
            : block.ayahs.length > 1
              ? `${block.ayahs[0].suraName} ${block.ayahs
                  .map((ayah) => ayah.ayahIndex)
                  .join(", ")}`
              : "";

        if (!isQuote && !isHadith && block.ayahs.length === 0) return null;
        if (isHadith && hadithList.length === 0) return null;

        return (
          <View
            key={block.id}
            style={[
              styles.previewTextBlock,
              {
                left: ITEM_WIDTH * blockStyle.x,
                top: previewHeight * blockStyle.y,
                maxWidth: ITEM_WIDTH * blockStyle.boxWidth,
                minHeight: previewHeight * blockStyle.boxMinHeight,
                padding: Math.max(2, blockStyle.padding * scale),
                borderRadius: Math.max(3, blockStyle.borderRadius * scale),
                backgroundColor: hexWithAlpha(
                  blockStyle.background,
                  blockStyle.backgroundOpacity,
                ),
              },
            ]}
          >
            {isQuote || isHadith ? (
              <Text
                allowFontScaling={false}
                numberOfLines={5}
                style={[
                  styles.previewQuoteText,
                  getFontStyle(blockStyle.font),
                  getTextFormatStyle(
                    blockStyle.bold,
                    blockStyle.italic,
                    blockStyle.underline,
                  ),
                  {
                    color: blockStyle.color,
                    fontSize: Math.max(5, blockStyle.size * scale),
                    lineHeight: Math.max(6, blockStyle.size * scale * 1.2),
                    textAlign: blockStyle.align,
                  },
                ]}
              >
                {isHadith
                  ? hadithList.map((h: { text: string }) => h.text).join("\n")
                  : block.text}
              </Text>
            ) : (
              <>
                {(block.ayahMode === "both" || block.ayahMode === "arabic") && (
                  <Text
                    allowFontScaling={false}
                    numberOfLines={3}
                    style={[
                      styles.previewAyahArabic,
                      getTextFormatStyle(
                        blockStyle.arabicBold ?? blockStyle.bold,
                        blockStyle.arabicItalic ?? blockStyle.italic,
                        blockStyle.arabicUnderline ?? blockStyle.underline,
                      ),
                      {
                        color: blockStyle.arabicColor ?? blockStyle.color,
                        fontSize: Math.max(
                          5,
                          (blockStyle.arabicSize ?? blockStyle.size + 4) *
                            scale,
                        ),
                        lineHeight: Math.max(
                          6,
                          (blockStyle.arabicSize ?? blockStyle.size + 4) *
                            scale *
                            1.35,
                        ),
                        textAlign:
                          blockStyle.align === "left"
                            ? "right"
                            : blockStyle.align,
                      },
                    ]}
                  >
                    {block.ayahs.map((ayah) => ayah.arabic).join("\n")}
                  </Text>
                )}
                {(block.ayahMode === "both" || block.ayahMode === "meal") && (
                  <Text
                    allowFontScaling={false}
                    numberOfLines={4}
                    style={[
                      styles.previewAyahMeal,
                      getFontStyle(blockStyle.font),
                      getTextFormatStyle(
                        blockStyle.mealBold ?? blockStyle.bold,
                        blockStyle.mealItalic ?? blockStyle.italic,
                        blockStyle.mealUnderline ?? blockStyle.underline,
                      ),
                      {
                        color: blockStyle.mealColor ?? blockStyle.color,
                        fontSize: Math.max(
                          5,
                          (blockStyle.mealSize ?? blockStyle.size) * scale,
                        ),
                        lineHeight: Math.max(
                          6,
                          (blockStyle.mealSize ?? blockStyle.size) *
                            scale *
                            1.25,
                        ),
                        marginTop: block.ayahMode === "both" ? 2 : 0,
                        textAlign: blockStyle.align,
                      },
                    ]}
                  >
                    {block.ayahs
                      .map((ayah) =>
                        block.ayahs.length > 1
                          ? `${ayah.ayahIndex}. ${ayah.meal}`
                          : ayah.meal,
                      )
                      .join("\n")}
                  </Text>
                )}
                <Text
                  allowFontScaling={false}
                  numberOfLines={1}
                  style={[
                    styles.previewAyahRef,
                    getTextFormatStyle(
                      blockStyle.refBold ?? blockStyle.bold,
                      blockStyle.refItalic ?? blockStyle.italic,
                      blockStyle.refUnderline ?? blockStyle.underline,
                    ),
                    {
                      color: blockStyle.refColor ?? blockStyle.color,
                      fontSize: Math.max(
                        4,
                        (blockStyle.refSize ??
                          Math.max(10, blockStyle.size - 4)) * scale,
                      ),
                      textAlign: blockStyle.align,
                    },
                  ]}
                >
                  {ayahReference}
                </Text>
              </>
            )}
          </View>
        );
      })}
      <View style={[styles.previewBrandStamp, watermarkPosition]}>
        <Image
          source={require("@/assets/images/android-icon-foreground.png")}
          style={styles.previewBrandIcon}
        />
        <Text allowFontScaling={false} style={styles.previewBrandText}>
          İslami Rehber
        </Text>
      </View>
    </ImageBackground>
  );
};

export default function StoryDraftsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [drafts, setDrafts] = useState<StoryDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<Pick<StoryDraft, "id" | "name"> | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadDrafts = async () => {
    setLoading(true);
    const data = await StoryDraftService.getDrafts();
    setDrafts(data);
    setLoading(false);
  };

  useEffect(() => {
    loadDrafts();
  }, []);

  const handleDelete = (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await StoryDraftService.deleteDraft(deleteTarget.id);
      setDrafts((prev) => prev.filter((draft) => draft.id !== deleteTarget.id));
      Toast.show({
        type: "success",
        text1: "Taslak silindi",
        text2: deleteTarget.name,
      });
      setDeleteTarget(null);
    } catch {
      Toast.show({
        type: "error",
        text1: "Taslak silinemedi",
        text2: "Silme işlemi sırasında bir sorun oluştu.",
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleSelect = (id: string) => {
    router.replace({
      pathname: "/screens/Main/ShareStoryScreen",
      params: { draftId: id },
    });
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.ui.level1 }]}>
      <RamadanPattern opacity={0.18} />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => router.back()}
            style={[styles.headerButton, { backgroundColor: theme.ui.level2 }]}
          >
            <IconSymbol
              family="Ionicons"
              name="chevron-back"
              size={20}
              color={theme.text.level2}
            />
          </TouchableOpacity>
          <Text
            allowFontScaling={false}
            style={[styles.headerTitle, { color: theme.text.level1 }]}
          >
            Taslaklarım
          </Text>
          <View style={{ width: 44 }} />
        </View>

        {loading ? (
          <View style={styles.emptyContainer}>
            <Text style={{ color: theme.text.level4 }}>Yükleniyor...</Text>
          </View>
        ) : drafts.length === 0 ? (
          <View style={styles.emptyContainer}>
            <IconSymbol
              family="Ionicons"
              name="document-text-outline"
              size={48}
              color={theme.ui.level4}
            />
            <Text
              allowFontScaling={false}
              style={[styles.emptyText, { color: theme.text.level3 }]}
            >
              Henüz kaydedilmiş bir taslağınız bulunmuyor.
            </Text>
          </View>
        ) : (
          <FlatList
            data={drafts}
            keyExtractor={(item) => item.id}
            numColumns={COLUMN_COUNT}
            contentContainerStyle={styles.listContent}
            columnWrapperStyle={styles.row}
            renderItem={({ item }) => {
              const imageSource = item.thumbnailUri
                ? { uri: item.thumbnailUri }
                : item.galleryImageUri
                  ? { uri: item.galleryImageUri }
                  : (SHARE_IMAGES.find((img) => img.id === item.selectedImageId)
                      ?.source ?? SHARE_IMAGES[0].source);
              const previewRadius = getDraftPreviewRadius(item);

              return (
                <View style={styles.draftItemContainer}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => handleSelect(item.id)}
                    style={[
                      styles.draftCard,
                      {
                        backgroundColor: "transparent",
                        borderColor: theme.ui.level3,
                        borderRadius: previewRadius,
                      },
                    ]}
                  >
                    <DraftPreview draft={item} imageSource={imageSource} />
                  </TouchableOpacity>
                  <View style={styles.draftInfoRow}>
                    <Text
                      allowFontScaling={false}
                      style={[styles.draftName, { color: theme.text.level1 }]}
                      numberOfLines={1}
                    >
                      {item.name}
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => handleDelete(item.id, item.name)}
                      style={styles.deleteButton}
                    >
                      <IconSymbol
                        family="Ionicons"
                        name="trash-outline"
                        size={14}
                        color="#EF4444"
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            }}
          />
        )}
      </SafeAreaView>

      <Modal
        visible={!!deleteTarget}
        animationType="fade"
        transparent
        onRequestClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      >
        <View style={styles.deleteModalOverlay}>
          <View style={[styles.deleteDialog, { backgroundColor: theme.ui.level1 }]}>
            <View
              style={[
                styles.deleteIconWrap,
                { backgroundColor: "#EF44441A", borderColor: "#EF444433" },
              ]}
            >
              <IconSymbol
                family="Ionicons"
                name="trash-outline"
                size={24}
                color="#EF4444"
              />
            </View>
            <Text
              allowFontScaling={false}
              style={[styles.deleteTitle, { color: theme.text.level1 }]}
            >
              Taslağı sil
            </Text>
            <Text
              allowFontScaling={false}
              style={[styles.deleteMessage, { color: theme.text.level3 }]}
            >
              {`"${deleteTarget?.name}" taslağı kalıcı olarak silinecek.`}
            </Text>
            <View style={styles.deleteActions}>
              <TouchableOpacity
                activeOpacity={0.8}
                disabled={deleting}
                onPress={() => setDeleteTarget(null)}
                style={[
                  styles.deleteCancelButton,
                  {
                    backgroundColor: theme.ui.level2,
                    borderColor: theme.ui.level3,
                  },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.deleteCancelText, { color: theme.text.level2 }]}
                >
                  Vazgeç
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.8}
                disabled={deleting}
                onPress={confirmDelete}
                style={styles.deleteConfirmButton}
              >
                {deleting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text allowFontScaling={false} style={styles.deleteConfirmText}>
                    Sil
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "900",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 16,
  },
  emptyText: {
    fontSize: 15,
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 22,
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
    gap: GRID_SPACING,
  },
  row: {
    gap: GRID_SPACING,
  },
  draftItemContainer: {
    width: ITEM_WIDTH,
    gap: 4,
  },
  draftCard: {
    width: "100%",
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },
  thumbnail: {
    width: "100%",
    overflow: "hidden",
  },
  previewScrim: {
    ...StyleSheet.absoluteFill,
  },
  previewTextBlock: {
    position: "absolute",
    overflow: "hidden",
  },
  previewQuoteText: {
    letterSpacing: 0,
  },
  previewAyahArabic: {
    fontWeight: "800",
    writingDirection: "rtl",
  },
  previewAyahMeal: {
    letterSpacing: 0,
  },
  previewAyahRef: {
    fontWeight: "800",
    marginTop: 2,
    opacity: 0.82,
  },
  previewBrandStamp: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 2,
    paddingVertical: 1,
    borderRadius: 999,
    backgroundColor: "#00000055",
  },
  previewBrandIcon: {
    width: 9,
    height: 9,
    borderRadius: 2,
  },
  previewBrandText: {
    color: "#fff",
    fontSize: 4,
    fontWeight: "800",
  },
  draftInfoRow: {
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignItems: "center",
    justifyContent: "space-between",
  },
  draftName: {
    flex: 1,
    fontSize: 11,
    fontWeight: "800",
    marginRight: 4,
  },
  deleteButton: {
    padding: 2,
  },
  deleteModalOverlay: {
    flex: 1,
    backgroundColor: "#00000099",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  deleteDialog: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
  },
  deleteIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  deleteTitle: {
    fontSize: 18,
    fontWeight: "900",
    marginBottom: 8,
  },
  deleteMessage: {
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 19,
    textAlign: "center",
    marginBottom: 18,
  },
  deleteActions: {
    width: "100%",
    flexDirection: "row",
    gap: 10,
  },
  deleteCancelButton: {
    flex: 1,
    height: 44,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteCancelText: {
    fontSize: 13,
    fontWeight: "900",
  },
  deleteConfirmButton: {
    flex: 1,
    height: 44,
    borderRadius: 13,
    backgroundColor: "#EF4444",
    alignItems: "center",
    justifyContent: "center",
  },
  deleteConfirmText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "900",
  },
});
