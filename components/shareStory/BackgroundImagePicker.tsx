import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import { Image as ExpoImage } from "expo-image";
import React, { memo, useCallback } from "react";
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
  IMAGE_CACHE_POLICY,
  IMAGE_THUMB_WIDTH,
  SHARE_IMAGES,
} from "./constants";

type BackgroundImagePickerProps = {
  galleryImageUri: string | null;
  selectedImageId: string;
  onPickGallery: () => void;
  onSelectImage: (id: string) => void;
};

function BackgroundImagePickerComponent({
  galleryImageUri,
  selectedImageId,
  onPickGallery,
  onSelectImage,
}: BackgroundImagePickerProps) {
  const theme = useTheme();

  const renderGalleryThumb = useCallback(
    () => (
      <TouchableOpacity
        activeOpacity={0.82}
        onPress={onPickGallery}
        style={[
          styles.imageThumbWrap,
          styles.galleryThumbWrap,
          {
            backgroundColor: theme.ui.level2,
            borderColor:
              selectedImageId === "gallery" ? theme.accent : theme.ui.level3,
          },
        ]}
      >
        {galleryImageUri ? (
          <ExpoImage
            source={{ uri: galleryImageUri }}
            contentFit="cover"
            cachePolicy={IMAGE_CACHE_POLICY}
            decodeFormat="rgb"
            priority="normal"
            recyclingKey={`gallery-thumb-${galleryImageUri}`}
            style={styles.imageThumb}
          />
        ) : (
          <View style={styles.galleryEmpty}>
            <IconSymbol
              family="Ionicons"
              name="image-outline"
              size={18}
              color={theme.text.level4}
            />
            <Text
              allowFontScaling={false}
              style={[styles.galleryEmptyText, { color: theme.text.level4 }]}
            >
              Galeri
            </Text>
          </View>
        )}
        <View style={[styles.galleryAddBadge, { backgroundColor: theme.accent }]}>
          <IconSymbol family="Ionicons" name="add" size={14} color="#fff" />
        </View>
      </TouchableOpacity>
    ),
    [
      galleryImageUri,
      onPickGallery,
      selectedImageId,
      theme.accent,
      theme.text.level4,
      theme.ui.level2,
      theme.ui.level3,
    ],
  );

  const renderBackgroundImageItem = useCallback(
    ({ item }: { item: (typeof SHARE_IMAGES)[number] }) => {
      const selected = item.id === selectedImageId;
      return (
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => onSelectImage(item.id)}
          style={[
            styles.imageThumbWrap,
            {
              borderColor: selected ? theme.accent : theme.ui.level3,
            },
          ]}
        >
          <ExpoImage
            source={item.source}
            contentFit="cover"
            cachePolicy={IMAGE_CACHE_POLICY}
            decodeFormat="rgb"
            priority={selected ? "high" : "low"}
            recyclingKey={`share-thumb-${item.id}`}
            transition={80}
            style={styles.imageThumb}
          />
        </TouchableOpacity>
      );
    },
    [onSelectImage, selectedImageId, theme.accent, theme.ui.level3],
  );

  return (
    <FlatList
      horizontal
      data={SHARE_IMAGES}
      keyExtractor={(item) => item.id}
      renderItem={renderBackgroundImageItem}
      ListHeaderComponent={renderGalleryThumb}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.imagePickerRow}
      initialNumToRender={8}
      maxToRenderPerBatch={6}
      updateCellsBatchingPeriod={40}
      windowSize={5}
      removeClippedSubviews={false}
      getItemLayout={(_, index) => ({
        length: IMAGE_THUMB_WIDTH,
        offset: IMAGE_THUMB_WIDTH * index,
        index,
      })}
    />
  );
}

export const BackgroundImagePicker = memo(BackgroundImagePickerComponent);

const styles = StyleSheet.create({
  imagePickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 2,
  },
  imageThumbWrap: {
    width: 58,
    aspectRatio: 9 / 16,
    borderRadius: 14,
    borderWidth: 2,
    overflow: "hidden",
  },
  galleryThumbWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  imageThumb: {
    width: "100%",
    height: "100%",
  },
  galleryEmpty: {
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 4,
  },
  galleryEmptyText: {
    fontSize: 9,
    fontWeight: "900",
  },
  galleryAddBadge: {
    position: "absolute",
    right: 5,
    bottom: 5,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
});
