import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import React, { memo } from "react";
import {
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export type HadithPickerItem = {
  id: number;
  category: string;
  rumor: string;
  source: string;
  hadith_text: string;
  explanation?: string;
};

type HadithPickerModalProps = {
  hadithSearchInput: string;
  hadiths: HadithPickerItem[];
  selectedHadithId?: number | null;
  visible: boolean;
  onChangeSearch: (text: string) => void;
  onClose: () => void;
  onSelectHadith: (hadith: HadithPickerItem) => void;
};

function HadithPickerModalComponent({
  hadithSearchInput,
  hadiths,
  selectedHadithId,
  visible,
  onChangeSearch,
  onClose,
  onSelectHadith,
}: HadithPickerModalProps) {
  const theme = useTheme();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.sheet, { backgroundColor: theme.ui.level1 }]}>
          <View style={styles.modalHeader}>
            <View style={{ flex: 1 }}>
              <Text
                allowFontScaling={false}
                style={[styles.modalTitle, { color: theme.text.level1 }]}
              >
                Hadis Seç
              </Text>
              <Text
                allowFontScaling={false}
                style={[styles.modalSub, { color: theme.text.level4 }]}
              >
                Hadisi arayarak tasarıma ekle
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={onClose}
              style={[
                styles.headerButton,
                { backgroundColor: theme.ui.level2 },
              ]}
            >
              <IconSymbol
                family="Ionicons"
                name="close"
                size={19}
                color={theme.text.level3}
              />
            </TouchableOpacity>
          </View>

          <TextInput
            value={hadithSearchInput}
            onChangeText={onChangeSearch}
            placeholder="Hadis metni, ravi veya kaynak ara..."
            placeholderTextColor={theme.text.level5}
            style={[
              styles.searchInput,
              {
                backgroundColor: theme.ui.level2,
                borderColor: theme.ui.level3,
                color: theme.text.level1,
              },
            ]}
          />

          <FlatList
            data={hadiths}
            keyExtractor={(item) => String(item.id)}
            showsVerticalScrollIndicator={false}
            style={styles.list}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const selected = selectedHadithId === item.id;
              return (
                <TouchableOpacity
                  activeOpacity={0.78}
                  onPress={() => onSelectHadith(item)}
                  style={[
                    styles.item,
                    {
                      backgroundColor: selected
                        ? `${theme.accent}18`
                        : theme.ui.level2,
                      borderColor: selected ? theme.accent : theme.ui.level3,
                    },
                  ]}
                >
                  <View style={styles.itemHeader}>
                    <View style={styles.itemTitleRow}>
                      <Text
                        allowFontScaling={false}
                        style={[styles.itemId, { color: theme.accent }]}
                      >
                        {item.id}
                      </Text>
                      <Text
                        allowFontScaling={false}
                        numberOfLines={1}
                        style={[
                          styles.itemSource,
                          { color: theme.text.level3 },
                        ]}
                      >
                        {item.source}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.check,
                        {
                          backgroundColor: selected
                            ? theme.accent
                            : "transparent",
                          borderColor: selected ? theme.accent : theme.ui.level4,
                        },
                      ]}
                    >
                      {selected ? (
                        <IconSymbol
                          family="Ionicons"
                          name="checkmark"
                          size={13}
                          color="#fff"
                        />
                      ) : null}
                    </View>
                  </View>

                  <Text
                    allowFontScaling={false}
                    numberOfLines={4}
                    style={[styles.itemText, { color: theme.text.level2 }]}
                  >
                    {item.hadith_text}
                  </Text>
                  <Text
                    allowFontScaling={false}
                    numberOfLines={1}
                    style={[styles.itemMeta, { color: theme.text.level5 }]}
                  >
                    {item.rumor} · {item.category}
                  </Text>
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <IconSymbol
                  family="MaterialCommunityIcons"
                  name="book-search-outline"
                  size={24}
                  color={theme.text.level5}
                />
                <Text
                  allowFontScaling={false}
                  style={[styles.emptyText, { color: theme.text.level4 }]}
                >
                  Eşleşen hadis bulunamadı.
                </Text>
              </View>
            }
          />
        </View>
      </View>
    </Modal>
  );
}

export const HadithPickerModal = memo(HadithPickerModalComponent);

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "#00000099",
    justifyContent: "flex-end",
  },
  sheet: {
    height: "84%",
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 24,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: "900",
  },
  modalSub: {
    fontSize: 11,
    fontWeight: "700",
    marginTop: 2,
  },
  headerButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  searchInput: {
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 12,
  },
  list: {
    flex: 1,
  },
  listContent: {
    gap: 10,
    paddingBottom: 12,
  },
  item: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 13,
  },
  itemHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 8,
  },
  itemTitleRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  itemId: {
    fontSize: 12,
    fontWeight: "900",
  },
  itemSource: {
    flex: 1,
    fontSize: 11,
    fontWeight: "800",
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  itemText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "600",
  },
  itemMeta: {
    marginTop: 8,
    fontSize: 10,
    fontWeight: "700",
  },
  emptyState: {
    minHeight: 180,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    fontWeight: "700",
  },
});
