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

type AyahPickerStep = "sura" | "ayah";

type SuraListItem = {
  index: string | number;
  turkishName: string;
};

type AyahListItem = {
  _index: string | number;
  _text: string;
};

type AyahPickerModalProps = {
  activeSuraName?: string;
  ayahSearchInput: string;
  filteredAyahs: AyahListItem[];
  filteredSuras: SuraListItem[];
  selectedAyahIndexes: number[];
  step: AyahPickerStep;
  suraSearchInput: string;
  visible: boolean;
  getSuraAyahMatchCount: (suraIndex: number) => number;
  onBackToSura: () => void;
  onChangeAyahSearch: (text: string) => void;
  onChangeSuraSearch: (text: string) => void;
  onClose: () => void;
  onConfirm: () => void;
  onSelectSura: (suraIndex: number) => void;
  onToggleAyah: (ayahIndex: number) => void;
};

function AyahPickerModalComponent({
  activeSuraName,
  ayahSearchInput,
  filteredAyahs,
  filteredSuras,
  selectedAyahIndexes,
  step,
  suraSearchInput,
  visible,
  getSuraAyahMatchCount,
  onBackToSura,
  onChangeAyahSearch,
  onChangeSuraSearch,
  onClose,
  onConfirm,
  onSelectSura,
  onToggleAyah,
}: AyahPickerModalProps) {
  const theme = useTheme();
  const searchValue = step === "sura" ? suraSearchInput : ayahSearchInput;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.ayahSheet, { backgroundColor: theme.ui.level1 }]}>
          <View style={styles.modalHeader}>
            <View>
              <Text
                allowFontScaling={false}
                style={[styles.modalTitle, { color: theme.text.level1 }]}
              >
                Ayet Seç
              </Text>
              <Text
                allowFontScaling={false}
                style={[styles.modalSub, { color: theme.text.level4 }]}
              >
                Sure ve ayeti seçerek tasarıma ekle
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
            value={searchValue}
            onChangeText={(text) => {
              if (step === "sura") {
                onChangeSuraSearch(text);
              } else {
                onChangeAyahSearch(text);
              }
            }}
            placeholder={
              step === "sura"
                ? "Sure adı veya ayet içeriği ara..."
                : "Ayet numarası veya içeriği ara..."
            }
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

          {step === "sura" ? (
            <FlatList
              data={filteredSuras}
              keyExtractor={(item) => String(item.index)}
              showsVerticalScrollIndicator={false}
              style={styles.modalList}
              renderItem={({ item }) => {
                const suraIndex = Number(item.index);
                const matchCount = getSuraAyahMatchCount(suraIndex);
                return (
                  <TouchableOpacity
                    activeOpacity={0.78}
                    onPress={() => onSelectSura(suraIndex)}
                    style={[
                      styles.suraItem,
                      {
                        backgroundColor: theme.ui.level2,
                        borderColor: theme.ui.level3,
                      },
                    ]}
                  >
                    <View style={styles.suraItemTop}>
                      <Text
                        allowFontScaling={false}
                        style={[styles.suraIndex, { color: theme.accent }]}
                      >
                        {item.index}
                      </Text>
                      <Text
                        allowFontScaling={false}
                        numberOfLines={1}
                        style={[styles.suraName, { color: theme.text.level2 }]}
                      >
                        {item.turkishName}
                      </Text>
                      <IconSymbol
                        family="Ionicons"
                        name="chevron-forward"
                        size={15}
                        color={theme.text.level5}
                      />
                    </View>
                    {matchCount > 0 ? (
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.suraMatchText,
                          { color: theme.text.level4 },
                        ]}
                      >
                        {matchCount} ayette arama eşleşmesi
                      </Text>
                    ) : null}
                  </TouchableOpacity>
                );
              }}
            />
          ) : (
            <>
              <View style={styles.ayahStepHeader}>
                <TouchableOpacity
                  activeOpacity={0.78}
                  onPress={onBackToSura}
                  style={[
                    styles.backToSuraButton,
                    {
                      backgroundColor: theme.ui.level2,
                      borderColor: theme.ui.level3,
                    },
                  ]}
                >
                  <IconSymbol
                    family="Ionicons"
                    name="chevron-back"
                    size={15}
                    color={theme.text.level3}
                  />
                  <Text
                    allowFontScaling={false}
                    style={[styles.backToSuraText, { color: theme.text.level3 }]}
                  >
                    Sureler
                  </Text>
                </TouchableOpacity>
                <Text
                  allowFontScaling={false}
                  numberOfLines={1}
                  style={[styles.selectedSuraTitle, { color: theme.text.level1 }]}
                >
                  {activeSuraName}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.selectedCountText, { color: theme.accent }]}
                >
                  {selectedAyahIndexes.length} seçili
                </Text>
              </View>

              <FlatList
                data={filteredAyahs}
                keyExtractor={(item) => String(item._index)}
                showsVerticalScrollIndicator={false}
                style={styles.modalList}
                renderItem={({ item }) => {
                  const ayahIndex = Number(item._index);
                  const selected = selectedAyahIndexes.includes(ayahIndex);
                  return (
                    <TouchableOpacity
                      activeOpacity={0.78}
                      onPress={() => onToggleAyah(ayahIndex)}
                      style={[
                        styles.ayahItem,
                        {
                          backgroundColor: selected
                            ? `${theme.accent}18`
                            : theme.ui.level2,
                          borderColor: selected
                            ? theme.accent
                            : theme.ui.level3,
                        },
                      ]}
                    >
                      <View style={styles.ayahItemHeader}>
                        <Text
                          allowFontScaling={false}
                          style={[styles.ayahItemRef, { color: theme.accent }]}
                        >
                          {activeSuraName} {item._index}
                        </Text>
                        <View
                          style={[
                            styles.ayahCheck,
                            {
                              backgroundColor: selected
                                ? theme.accent
                                : "transparent",
                              borderColor: selected
                                ? theme.accent
                                : theme.ui.level4,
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
                        style={[styles.ayahItemText, { color: theme.text.level2 }]}
                      >
                        {item._text}
                      </Text>
                    </TouchableOpacity>
                  );
                }}
              />

              <TouchableOpacity
                activeOpacity={0.84}
                onPress={onConfirm}
                style={[
                  styles.confirmAyahButton,
                  { backgroundColor: theme.accent },
                ]}
              >
                <Text allowFontScaling={false} style={styles.confirmAyahText}>
                  {selectedAyahIndexes.length} ayeti ekle
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

export const AyahPickerModal = memo(AyahPickerModalComponent);

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "#00000099",
    justifyContent: "flex-end",
  },
  ayahSheet: {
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
  modalList: {
    flex: 1,
  },
  suraItem: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
    marginBottom: 8,
  },
  suraItemTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  suraIndex: {
    width: 32,
    fontSize: 13,
    fontWeight: "900",
  },
  suraName: {
    flex: 1,
    fontSize: 14,
    fontWeight: "800",
  },
  suraMatchText: {
    marginLeft: 42,
    marginTop: 6,
    fontSize: 11,
    fontWeight: "700",
  },
  ayahStepHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  backToSuraButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    height: 34,
  },
  backToSuraText: {
    fontSize: 11,
    fontWeight: "800",
  },
  selectedSuraTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "900",
  },
  selectedCountText: {
    fontSize: 11,
    fontWeight: "900",
  },
  ayahItem: {
    borderWidth: 1,
    borderRadius: 15,
    padding: 13,
    marginBottom: 9,
  },
  ayahItemHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  ayahItemRef: {
    fontSize: 12,
    fontWeight: "900",
  },
  ayahCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  ayahItemText: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: "600",
  },
  confirmAyahButton: {
    height: 48,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
  },
  confirmAyahText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "900",
  },
});
