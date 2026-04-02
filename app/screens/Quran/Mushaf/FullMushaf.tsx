import IconSymbol from "@/components/IconSymbol";
import { useQuran } from "@/context/QuranContext";
import { useSettings } from "@/context/SettingsContext";
import quranPages from "@/json/QuranByPages.json";
import quranInfo from "@/json/QuranInfo.json";
import { useTheme } from "@/hooks/useTheme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const FullMushaf = () => {
  const { savedPage, isLoaded, setCurrentPage, currentPage, loadSavedPage } =
    useQuran();
  const { settingsState: settings } = useSettings(); // settings.language için
  const theme = useTheme();

  const flatListRef = useRef<FlatList>(null);

  const [fontSize, setFontSize] = useState<number>(24);
  const [isJumpModalVisible, setIsJumpModalVisible] = useState(false);
  const [jumpPageInput, setJumpPageInput] = useState("");

  const getArabicNumber = (number: string | number) => {
    const arabicNumbers = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
    return String(number)
      .split("")
      .map((n) => arabicNumbers[Number(n)])
      .join("");
  };

  const onViewableItemsChanged = useCallback(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      const pageNum = viewableItems[0].item.page_index;
      setCurrentPage(pageNum);
    }
  }, []);

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
  }).current;

  const getLocalizedSuraName = (arabicNameKey: string) => {
    const suraInfo = quranInfo.sura.find((s) => s.arabicName === arabicNameKey);
    if (!suraInfo) return arabicNameKey;
    if (settings.language === "en") return `${suraInfo.englishName} Surah`;
    if (settings.language === "ar") return `سورة ${suraInfo.arabicName}`;
    return `${suraInfo.turkishName} Suresi`;
  };

  // 🌟 YENİ: MANUEL KAYDETME (ASYNC STORAGE)
  const handleSaveBookmark = async () => {
    try {
      await AsyncStorage.setItem("mushaf_saved_page", currentPage.toString());
      Alert.alert(
        "Yer İmi Eklendi",
        `${currentPage}. Sayfa başarıyla kaydedildi.`,
      );
      loadSavedPage(); // Kaydedilen sayfayı hemen güncellemek için
    } catch (error) {
      Alert.alert("Hata", "Sayfa kaydedilirken bir sorun oluştu.");
    }
  };

  // 🌟 YENİ: KAYITLI SAYFAYA GİT (ASYNC STORAGE)
  const handleGoToBookmark = async () => {
    try {
      const savedPage = await AsyncStorage.getItem("mushaf_saved_page");
      if (savedPage) {
        const targetPage = parseInt(savedPage, 10);
        flatListRef.current?.scrollToIndex({
          index: targetPage - 1,
          animated: true,
        });
      } else {
        Alert.alert("Bilgi", "Henüz kaydedilmiş bir sayfa bulunmuyor.");
      }
    } catch (error) {
      console.error("Sayfaya gidilemedi:", error);
    }
  };

  const handleJumpToPage = () => {
    const target = parseInt(jumpPageInput);
    if (isNaN(target) || target < 1 || target > 604) {
      Alert.alert("Hata", "Lütfen 1 ile 604 arasında bir sayfa girin.");
      return;
    }
    flatListRef.current?.scrollToIndex({
      index: target - 1,
      animated: false,
    });
    setIsJumpModalVisible(false);
    setJumpPageInput("");
  };

  const renderPage = ({ item: pageData }: { item: any }) => {
    return (
      <View
        style={{
          width: SCREEN_WIDTH,
          paddingHorizontal: 10,
          paddingVertical: 5,
        }}
      >
        <View style={styles.pageContainer}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 20 }}
          >
            {Object.entries(pageData.verses_by_sura).map(
              ([suraName, verses]: [string, any]) => {
                const localizedSuraName = getLocalizedSuraName(suraName);

                return (
                  <View key={suraName} style={{ marginBottom: 15 }}>
                    <View style={[styles.surahHeaderContainer, { backgroundColor: theme.ui.level1 }]}>
                      <View style={[styles.surahHeader, { backgroundColor: `${theme.ui.level3}80`, borderColor: theme.accent }]}>
                        <Text
                          allowFontScaling={false}
                          style={[styles.surahHeaderText, { color: theme.accent }]}
                        >
                          {localizedSuraName}
                        </Text>
                      </View>
                    </View>

                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.mushafContainer,
                        { lineHeight: fontSize * 2.5 },
                      ]}
                    >
                      {verses.map((ayah: any) => {
                        if (ayah.index === 0) {
                          return (
                            <Text
                              allowFontScaling={false}
                              key={`bismillah-${suraName}`}
                              style={[
                                styles.bismillahText,
                                { fontSize: fontSize * 0.8, color: theme.accent },
                              ]}
                            >
                              {ayah.text}
                              {"\n"}
                            </Text>
                          );
                        }

                        return (
                          <Text
                            allowFontScaling={false}
                            key={`${suraName}-${ayah.index}`}
                          >
                            <Text
                              allowFontScaling={false}
                              style={[
                                styles.arabicText,
                                { fontSize: fontSize, color: theme.text.level1 },
                              ]}
                            >
                              {ayah.text}
                            </Text>
                            <Text
                              allowFontScaling={false}
                              style={[
                                styles.ayahStop,
                                { fontSize: fontSize * 0.75, color: theme.warning },
                              ]}
                            >
                              {" "}
                              ﴿{getArabicNumber(ayah.index)}﴾{" "}
                            </Text>
                          </Text>
                        );
                      })}
                    </Text>
                  </View>
                );
              },
            )}
          </ScrollView>
        </View>
      </View>
    );
  };

  // Hafızadan sayfa yüklenene kadar boş bir ekran (veya loading) gösteriyoruz
  // Bu sayede FlatList yüklendiğinde doğrudan "initialScrollIndex" ile doğru sayfadan başlatabiliyoruz.
  if (!isLoaded) {
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: theme.ui.level1,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator size="large" color={theme.accent} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      {/* HEADER */}
      <View style={[styles.header, { borderBottomColor: theme.ui.level3 }]}>
        <TouchableOpacity onPress={router.back}>
          <IconSymbol
            family="MaterialCommunityIcons"
            name="keyboard-backspace"
            size={28}
            color={theme.text.level2}
          />
        </TouchableOpacity>

        <View style={{ alignItems: "center" }}>
          <Text allowFontScaling={false} style={[styles.headerTitle, { color: theme.accent }]}>
            {settings.language === "en"
              ? "Holy Quran"
              : settings.language === "ar"
                ? "القرآن الكريم"
                : "Kur'an-ı Kerim"}
          </Text>
          <Text allowFontScaling={false} style={[styles.headerSubtitle, { color: theme.text.level4 }]}>
            {settings.language === "en"
              ? "Page"
              : settings.language === "ar"
                ? "صفحة"
                : "Sayfa"}{" "}
            {currentPage} / 604
          </Text>
        </View>

        <IconSymbol
          name="book-open-page-variant"
          family="MaterialCommunityIcons"
          size={24}
          color={theme.accent}
        />
      </View>
      {/* ALT KONTROL ÇUBUĞU */}
      <View style={[styles.bottomBar, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}>
        <TouchableOpacity
          style={[styles.bottomBtn, { backgroundColor: theme.ui.level3 }]}
          onPress={() => setFontSize((f) => Math.max(16, f - 2))}
        >
          <IconSymbol
            family="MaterialCommunityIcons"
            name="format-font-size-decrease"
            size={22}
            color={theme.text.level1}
          />
        </TouchableOpacity>
        <Text
          allowFontScaling={false}
          style={{ color: theme.text.level1, fontSize: 20, fontWeight: "400" }}
        >
          {fontSize}
        </Text>
        <TouchableOpacity
          style={[styles.bottomBtn, { backgroundColor: theme.ui.level3 }]}
          onPress={() => setFontSize((f) => Math.min(48, f + 2))}
        >
          <IconSymbol
            family="MaterialCommunityIcons"
            name="format-font-size-increase"
            size={22}
            color={theme.text.level1}
          />
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: theme.ui.level4 }]} />

        <TouchableOpacity style={[styles.bottomBtn, { backgroundColor: theme.ui.level3 }]} onPress={handleSaveBookmark}>
          <IconSymbol
            family="Ionicons"
            name="bookmark-outline"
            size={22}
            color={theme.success}
          />
        </TouchableOpacity>
        <Text
          allowFontScaling={false}
          style={{ color: theme.text.level1, fontSize: 20, fontWeight: "400" }}
        >
          {savedPage !== null ? savedPage : "N/A"}
        </Text>

        <TouchableOpacity style={[styles.bottomBtn, { backgroundColor: theme.ui.level3 }]} onPress={handleGoToBookmark}>
          <IconSymbol
            family="Ionicons"
            name={
              savedPage !== null
                ? savedPage - currentPage > 0
                  ? "arrow-undo"
                  : savedPage - currentPage < 0
                    ? "arrow-redo"
                    : "bookmarks"
                : "bookmarks-outline"
            }
            size={22}
            color={theme.success}
          />
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: theme.ui.level4 }]} />

        <TouchableOpacity
          style={[styles.bottomBtn, { backgroundColor: theme.ui.level3 }]}
          onPress={() => setIsJumpModalVisible(true)}
        >
          <IconSymbol
            family="Ionicons"
            name="search"
            size={22}
            color={theme.warning}
          />
        </TouchableOpacity>
      </View>

      {/* MUSHAF (SAYFALAR) */}
      <FlatList
        ref={flatListRef}
        data={quranPages}
        keyExtractor={(item) => item.page_index.toString()}
        renderItem={renderPage}
        horizontal
        pagingEnabled
        inverted
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        initialScrollIndex={currentPage - 1} // 🌟 YENİ: Yüklenir yüklenmez direkt kayıtlı sayfayı açar
        initialNumToRender={2}
        maxToRenderPerBatch={3}
        windowSize={5}
        getItemLayout={(data, index) => ({
          length: SCREEN_WIDTH,
          offset: SCREEN_WIDTH * index,
          index,
        })}
      />

      {/* SAYFAYA GİT MODALI */}
      <Modal
        visible={isJumpModalVisible}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}>
            <Text allowFontScaling={false} style={[styles.modalTitle, { color: theme.text.level1 }]}>
              Sayfaya Git
            </Text>
            <TextInput
              allowFontScaling={false}
              style={[styles.modalInput, { backgroundColor: theme.ui.level3, color: theme.text.level1, borderColor: theme.accent }]}
              keyboardType="number-pad"
              placeholder="1 ile 604 arası..."
              placeholderTextColor={theme.text.level5}
              value={jumpPageInput}
              onChangeText={setJumpPageInput}
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalBtnCancel, { backgroundColor: `${theme.error}20`, borderColor: theme.error }]}
                onPress={() => setIsJumpModalVisible(false)}
              >
                <Text
                  allowFontScaling={false}
                  style={{ color: theme.error, fontWeight: "bold" }}
                >
                  İptal
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtnGo, { backgroundColor: theme.success }]}
                onPress={handleJumpToPage}
              >
                <Text
                  allowFontScaling={false}
                  style={{ color: "#fff", fontWeight: "bold" }}
                >
                  Git
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default FullMushaf;

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 5,
    marginBottom: 5,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 22, fontWeight: "bold" },
  headerSubtitle: { fontSize: 14 },

  pageContainer: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 15,
  },
  mushafContainer: {
    textAlign: "justify",
    writingDirection: "rtl",
  },
  arabicText: {
    fontWeight: "bold",
    lineHeight: 50,
  },
  ayahStop: {
    fontWeight: "bold",
  },
  surahHeaderContainer: {
    width: "100%",
    alignItems: "center",
    marginBottom: 0,
    marginTop: 0,
  },
  surahHeader: {
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: 15,
    alignItems: "center",
    borderWidth: 1,
  },
  surahHeaderText: {
    fontSize: 16,
    fontWeight: "bold",
  },
  bismillahText: {
    fontWeight: "bold",
    textAlign: "center",
    width: "100%",
  },

  bottomBar: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    marginHorizontal: 10,
    borderRadius: 15,
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 5,
  },
  bottomBtn: {
    padding: 5,
    borderRadius: 12,
  },
  divider: {
    width: 1,
    height: 30,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "80%",
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
  },
  modalInput: {
    width: "100%",
    fontSize: 20,
    textAlign: "center",
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: "row",
    gap: 15,
    width: "100%",
    justifyContent: "space-between",
  },
  modalBtnCancel: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
  },
  modalBtnGo: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    borderRadius: 10,
  },
});
