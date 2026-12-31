import IconSymbol from "@/components/IconSymbol";
import SwitchToggle from "@/components/SwitchToggle";
import { getAyahAudioUrl, QURAN_AUDIO_RECITERS } from "@/data/quran-audio";
import { useSettings } from "@/context/SettingsContext";
import { useTheme } from "@/hooks/useTheme";
import { createAudioPlayer, setAudioModeAsync, AudioPlayer } from "expo-audio";
import React, { memo, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Toast from "react-native-toast-message";

const QURAN_AUDIO_FOLLOW_COUNT_OPTIONS = [0, 1, 2] as const;

type QuranSettingsModalProps = {
  visible: boolean;
  onClose: () => void;
};

function QuranSettingsModalComponent({
  visible,
  onClose,
}: QuranSettingsModalProps) {
  const theme = useTheme();
  const { settingsState: settings, updateSetting } = useSettings();
  const [previewReciterId, setPreviewReciterId] = useState<string | null>(null);
  const previewSoundRef = useRef<AudioPlayer | null>(null);
  const previewSubRef = useRef<{ remove: () => void } | null>(null);

  const cleanupPreviewSound = () => {
    try {
      previewSubRef.current?.remove();
    } catch {}
    previewSubRef.current = null;
    if (previewSoundRef.current) {
      try {
        previewSoundRef.current.remove();
      } catch {}
      previewSoundRef.current = null;
    }
  };

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'duckOthers',
    }).catch(() => {});

    return () => {
      cleanupPreviewSound();
    };
  }, []);

  useEffect(() => {
    if (visible) return;

    cleanupPreviewSound();
    setPreviewReciterId(null);
  }, [visible]);

  const playReciterPreview = async (
    reciterId: (typeof QURAN_AUDIO_RECITERS)[number]["id"],
  ) => {
    setPreviewReciterId(reciterId);
    try {
      cleanupPreviewSound();

      const player = createAudioPlayer({ uri: getAyahAudioUrl(reciterId, 1, 1) });
      player.play();
      previewSoundRef.current = player;
      previewSubRef.current = player.addListener("playbackStatusUpdate", (status) => {
        if (!status.isLoaded) return;
        if (status.didJustFinish) {
          cleanupPreviewSound();
          setPreviewReciterId(null);
        }
      });
    } catch (error) {
      console.warn("Okuyucu örnek sesi çalınamadı:", error);
      setPreviewReciterId(null);
      Toast.show({
        type: "error",
        text1: "Örnek ses çalınamadı",
        text2: "İnternet bağlantınızı kontrol edin.",
      });
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.ui.level1,
              borderColor: theme.ui.level3,
            },
          ]}
        >
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.headerTextBlock}>
              <Text
                allowFontScaling={false}
                style={[styles.title, { color: theme.text.level1 }]}
              >
                Kuran Ayarları
              </Text>
              <Text
                allowFontScaling={false}
                style={[styles.subtitle, { color: theme.text.level3 }]}
              >
                Meal ve ayet seslendirme tercihleri
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={onClose}
              style={[
                styles.closeButton,
                { backgroundColor: theme.ui.level3 },
              ]}
            >
              <IconSymbol
                family="Ionicons"
                name="close"
                size={18}
                color={theme.text.level3}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <View
              style={[
                styles.section,
                {
                  backgroundColor: theme.ui.level2,
                  borderColor: theme.ui.level3,
                },
              ]}
            >
              <View style={styles.sectionHeader}>
                <IconSymbol
                  name="book-open-variant"
                  family="MaterialCommunityIcons"
                  size={18}
                  color={theme.accent}
                />
                <View style={styles.sectionHeaderText}>
                  <Text
                    allowFontScaling={false}
                    style={[styles.sectionTitle, { color: theme.text.level1 }]}
                  >
                    Kuran Meali
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={[styles.sectionDesc, { color: theme.text.level3 }]}
                  >
                    Sure açıldığında kullanılacak meal kaynağı
                  </Text>
                </View>
              </View>

              <View style={styles.settingRow}>
                <View style={styles.settingTextBlock}>
                  <Text
                    allowFontScaling={false}
                    style={[styles.settingTitle, { color: theme.text.level2 }]}
                  >
                    Çevrimdışı Mod
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={[styles.settingDesc, { color: theme.text.level4 }]}
                  >
                    {settings.quranOfflineMode
                      ? "Yerel JSON kullanılıyor - internet gerekmez"
                      : "API üzerinden meal çekiliyor"}
                  </Text>
                </View>
                <SwitchToggle
                  value={settings.quranOfflineMode}
                  onValueChange={(val: boolean) => {
                    updateSetting("quranOfflineMode", val);
                    updateSetting(
                      "quranTranslation",
                      val ? "offline.diyanet" : "tr.diyanet",
                    );
                  }}
                />
              </View>

              <View style={[styles.divider, { backgroundColor: theme.ui.level3 }]} />
              <Text
                allowFontScaling={false}
                style={[styles.eyebrow, { color: theme.text.level5 }]}
              >
                MEAL SEÇİMİ
              </Text>
              <View style={styles.mealChipGrid}>
                {(settings.quranOfflineMode
                  ? [
                      {
                        id: "offline.diyanet",
                        label: "Diyanet İşleri",
                        desc: "TR Türkçe · Yerel",
                      },
                      {
                        id: "offline.elmalili",
                        label: "Elmalılı H. Yazır",
                        desc: "TR Osmanlıca · Yerel",
                      },
                      {
                        id: "offline.saheeh",
                        label: "Saheeh Int.",
                        desc: "EN İngilizce · Yerel",
                      },
                      {
                        id: "offline.yusufali",
                        label: "Yusuf Ali",
                        desc: "EN İngilizce · Yerel",
                      },
                    ]
                  : [
                      {
                        id: "tr.diyanet",
                        label: "Diyanet (API)",
                        desc: "TR Türkçe · Online",
                      },
                      {
                        id: "en.sahih",
                        label: "Sahih Int.",
                        desc: "EN İngilizce · Online",
                      },
                      {
                        id: "en.yusufali",
                        label: "Yusuf Ali",
                        desc: "EN İngilizce · Online",
                      },
                      {
                        id: "tr.transliteration",
                        label: "Transliterasyon",
                        desc: "Latin harf okunuş",
                      },
                    ]
                ).map((meal) => {
                  const isSelected = settings.quranTranslation === meal.id;
                  return (
                    <TouchableOpacity
                      key={meal.id}
                      onPress={() => updateSetting("quranTranslation", meal.id)}
                      activeOpacity={0.75}
                      style={[
                        styles.mealChip,
                        {
                          borderColor: isSelected
                            ? theme.accent
                            : theme.ui.level4,
                          backgroundColor: isSelected
                            ? `${theme.accent}14`
                            : theme.ui.level3,
                        },
                      ]}
                    >
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.mealChipTitle,
                          {
                            color: isSelected
                              ? theme.accent
                              : theme.text.level2,
                          },
                        ]}
                      >
                        {meal.label}
                      </Text>
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.mealChipDesc,
                          {
                            color: isSelected
                              ? theme.accent
                              : theme.text.level5,
                          },
                        ]}
                      >
                        {meal.desc}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {[
                {
                  key: "suraMealDisplay" as const,
                  label: "Sure Ekranı",
                  icon: "book-open-page-variant",
                },
                {
                  key: "juzMealDisplay" as const,
                  label: "Cüz Ekranı",
                  icon: "book-multiple",
                },
              ].map(({ key, label, icon }) => (
                <View key={key} style={styles.displayGroup}>
                  <View style={styles.displayHeader}>
                    <IconSymbol
                      name={icon}
                      family="MaterialCommunityIcons"
                      size={14}
                      color={theme.text.level3}
                    />
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.displayTitle,
                        { color: theme.text.level3 },
                      ]}
                    >
                      {label} - Meal Görünümü
                    </Text>
                  </View>
                  <View style={styles.segmentRow}>
                    {(
                      [
                        { id: "auto", label: "Otomatik Açık", icon: "eye" },
                        {
                          id: "tap",
                          label: "Basılınca Açılır",
                          icon: "hand-pointer",
                        },
                      ] as const
                    ).map((opt) => {
                      const isSelected = settings[key] === opt.id;
                      return (
                        <TouchableOpacity
                          key={opt.id}
                          onPress={() => updateSetting(key, opt.id)}
                          activeOpacity={0.75}
                          style={[
                            styles.segmentButton,
                            {
                              borderColor: isSelected
                                ? theme.accent
                                : theme.ui.level4,
                              backgroundColor: isSelected
                                ? `${theme.accent}14`
                                : theme.ui.level3,
                            },
                          ]}
                        >
                          <IconSymbol
                            name={opt.icon}
                            family="FontAwesome5"
                            size={14}
                            color={
                              isSelected ? theme.accent : theme.text.level4
                            }
                          />
                          <Text
                            allowFontScaling={false}
                            style={[
                              styles.segmentText,
                              {
                                color: isSelected
                                  ? theme.accent
                                  : theme.text.level3,
                              },
                            ]}
                          >
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ))}
            </View>

            <View
              style={[
                styles.section,
                {
                  backgroundColor: theme.ui.level2,
                  borderColor: theme.ui.level3,
                },
              ]}
            >
              <View style={styles.sectionHeader}>
                <IconSymbol
                  name="headphones"
                  family="Feather"
                  size={18}
                  color={theme.accent}
                />
                <View style={styles.sectionHeaderText}>
                  <Text
                    allowFontScaling={false}
                    style={[styles.sectionTitle, { color: theme.text.level1 }]}
                  >
                    Ayet Seslendirme
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={[styles.sectionDesc, { color: theme.text.level3 }]}
                  >
                    Okuyucu ve ayet sesinin devam davranışı
                  </Text>
                </View>
              </View>

              <AudioToggleRow
                title="Sure sonuna kadar sırayla oku"
                description={
                  settings.quranAudioContinuous
                    ? "Ses ikonuna basılan ayetten itibaren devam eder"
                    : "Ses ikonuna basınca sadece o ayet okunur"
                }
                value={settings.quranAudioContinuous}
                onChange={(val) => updateSetting("quranAudioContinuous", val)}
              />
              <AudioToggleRow
                bordered
                title="Okunan ayete odaklan"
                description={
                  settings.quranAudioFocusAyah
                    ? "Ses başladığında ayet ekranda görünür konuma gelir"
                    : "Ses çalarken ekran konumu değişmez"
                }
                value={settings.quranAudioFocusAyah}
                onChange={(val) => updateSetting("quranAudioFocusAyah", val)}
              />

              <View style={[styles.divider, { backgroundColor: theme.ui.level3 }]} />
              <AudioToggleRow
                title="Takip modu"
                description={
                  settings.quranAudioFollowMode
                    ? `${settings.quranAudioFollowBeforeCount} geri, aktif ayet, ${settings.quranAudioFollowAfterCount} ileri gösterilir`
                    : "Ses panelinde sadece mini oynatıcı gösterilir"
                }
                value={settings.quranAudioFollowMode}
                onChange={(val) => updateSetting("quranAudioFollowMode", val)}
              />

              <View style={styles.followCountGroup}>
                {[
                  {
                    key: "quranAudioFollowBeforeCount" as const,
                    label: "Geri ayet",
                    value: settings.quranAudioFollowBeforeCount,
                  },
                  {
                    key: "quranAudioFollowAfterCount" as const,
                    label: "İleri ayet",
                    value: settings.quranAudioFollowAfterCount,
                  },
                ].map((option) => (
                  <View key={option.key} style={styles.followCountRow}>
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.followCountLabel,
                        { color: theme.text.level3 },
                      ]}
                    >
                      {option.label}
                    </Text>
                    <View style={styles.followCountButtons}>
                      {QURAN_AUDIO_FOLLOW_COUNT_OPTIONS.map((count) => {
                        const isSelected = option.value === count;

                        return (
                          <TouchableOpacity
                            key={`${option.key}-${count}`}
                            activeOpacity={0.78}
                            onPress={() => updateSetting(option.key, count)}
                            style={[
                              styles.followCountButton,
                              {
                                borderColor: isSelected
                                  ? theme.accent
                                  : theme.ui.level4,
                                backgroundColor: isSelected
                                  ? `${theme.accent}18`
                                  : theme.ui.level3,
                              },
                            ]}
                          >
                            <Text
                              allowFontScaling={false}
                              style={[
                                styles.followCountText,
                                {
                                  color: isSelected
                                    ? theme.accent
                                    : theme.text.level4,
                                },
                              ]}
                            >
                              {count}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                ))}
              </View>

              <View style={[styles.divider, { backgroundColor: theme.ui.level3 }]} />
              <Text
                allowFontScaling={false}
                style={[styles.eyebrow, { color: theme.text.level5 }]}
              >
                OKUYUCU SEÇİMİ
              </Text>

              <View style={styles.reciterList}>
                {QURAN_AUDIO_RECITERS.map((reciter) => {
                  const isSelected = settings.quranAudioReciter === reciter.id;
                  const isPreviewing = previewReciterId === reciter.id;

                  return (
                    <TouchableOpacity
                      key={reciter.id}
                      activeOpacity={0.78}
                      onPress={async () => {
                        await updateSetting("quranAudioReciter", reciter.id);
                        playReciterPreview(reciter.id);
                      }}
                      style={[
                        styles.reciterItem,
                        {
                          borderColor: isSelected
                            ? theme.accent
                            : theme.ui.level4,
                          backgroundColor: isSelected
                            ? `${theme.accent}14`
                            : theme.ui.level3,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.reciterIcon,
                          {
                            backgroundColor: isSelected
                              ? `${theme.accent}24`
                              : theme.ui.level2,
                          },
                        ]}
                      >
                        {isPreviewing ? (
                          <ActivityIndicator size={16} color={theme.accent} />
                        ) : (
                          <IconSymbol
                            name={isSelected ? "volume-2" : "volume-1"}
                            family="Feather"
                            size={16}
                            color={
                              isSelected ? theme.accent : theme.text.level4
                            }
                          />
                        )}
                      </View>
                      <View style={styles.reciterTextBlock}>
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.reciterTitle,
                            {
                              color: isSelected
                                ? theme.accent
                                : theme.text.level2,
                            },
                          ]}
                        >
                          {reciter.label}
                        </Text>
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.reciterDesc,
                            {
                              color: isSelected
                                ? theme.accent
                                : theme.text.level5,
                            },
                          ]}
                        >
                          {reciter.id} · {reciter.bitrate} · Fatiha 1 örnek
                        </Text>
                      </View>
                      {isSelected && (
                        <IconSymbol
                          name="check-circle"
                          family="Feather"
                          size={18}
                          color={theme.accent}
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

type AudioToggleRowProps = {
  title: string;
  description: string;
  value: boolean;
  bordered?: boolean;
  onChange: (value: boolean) => void;
};

function AudioToggleRow({
  title,
  description,
  value,
  bordered = false,
  onChange,
}: AudioToggleRowProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.settingRow,
        bordered && {
          paddingTop: 12,
          borderTopWidth: 1,
          borderTopColor: theme.ui.level3,
        },
      ]}
    >
      <View style={styles.settingTextBlock}>
        <Text
          allowFontScaling={false}
          style={[styles.settingTitle, { color: theme.text.level2 }]}
        >
          {title}
        </Text>
        <Text
          allowFontScaling={false}
          style={[styles.settingDesc, { color: theme.text.level4 }]}
        >
          {description}
        </Text>
      </View>
      <SwitchToggle value={value} onValueChange={onChange} />
    </View>
  );
}

export const QuranSettingsModal = memo(QuranSettingsModalComponent);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "#00000099",
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  sheet: {
    maxHeight: "88%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingTop: 8,
    overflow: "hidden",
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#94A3B8",
    opacity: 0.55,
    alignSelf: "center",
    marginBottom: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  headerTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 18,
    fontWeight: "900",
  },
  subtitle: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: "600",
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingBottom: 28,
    gap: 12,
  },
  section: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  sectionHeaderText: {
    flex: 1,
    minWidth: 0,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  sectionDesc: {
    marginTop: 1,
    fontSize: 11,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  settingTextBlock: {
    flex: 1,
    paddingRight: 10,
  },
  settingTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  settingDesc: {
    marginTop: 1,
    fontSize: 11,
  },
  divider: {
    height: 1,
    marginBottom: 12,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  mealChipGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  mealChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  mealChipTitle: {
    fontSize: 12,
    fontWeight: "800",
  },
  mealChipDesc: {
    marginTop: 2,
    fontSize: 10,
  },
  displayGroup: {
    marginTop: 14,
  },
  displayHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  displayTitle: {
    fontSize: 12,
    fontWeight: "700",
  },
  segmentRow: {
    flexDirection: "row",
    gap: 8,
  },
  segmentButton: {
    flex: 1,
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: "800",
  },
  followCountGroup: {
    gap: 10,
    marginBottom: 12,
  },
  followCountRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  followCountLabel: {
    fontSize: 12,
    fontWeight: "800",
  },
  followCountButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  followCountButton: {
    width: 34,
    height: 30,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  followCountText: {
    fontSize: 12,
    fontWeight: "900",
  },
  reciterList: {
    gap: 8,
  },
  reciterItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  reciterIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  reciterTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  reciterTitle: {
    fontSize: 12,
    fontWeight: "900",
  },
  reciterDesc: {
    marginTop: 2,
    fontSize: 10,
  },
});
