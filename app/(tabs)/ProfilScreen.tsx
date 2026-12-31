import AgePickerModal from "@/components/AgePickerModal";
import IconSymbol from "@/components/IconSymbol";
import TabScrollMarker from "@/components/navigation/TabScrollMarker";
import NotesCard from "@/components/NotesCard"; // ← yeni bileşen
import RamadanPattern from "@/components/RamadanPattern";
import { useSettings } from "@/context/SettingsContext";
import { useUserContent } from "@/context/UserContentContext";
import { useWorship } from "@/context/WorshipContext";
import { useReminders } from "@/context/RemindersContext";
import { supabase } from "@/database/supabase";
import { useKazaStats } from "@/hooks/useKazaStats";
import { useTabBarScrollSync } from "@/hooks/useTabBarScrollSync";
import { useTheme } from "@/hooks/useTheme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  computeChangedCategories,
  forceRestoreUserData,
  type SyncCategory,
} from "@/services/CloudSyncService";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Toast from "react-native-toast-message";
import StatsScreen from "../screens/Profile/StatsScreen";

const AVATARS = [
  require("@/assets/avatars/0.png"),
  require("@/assets/avatars/1.png"),
];

const MONTHS = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
];

interface DateValue {
  day: number;
  month: number;
  year: number;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const ScalePressable = ({
  children,
  onPress,
  style,
  scaleTo = 0.975,
}: {
  children: React.ReactNode;
  onPress: () => void;
  style: any;
  scaleTo?: number;
}) => {
  const scale = React.useRef(new Animated.Value(1)).current;

  const animateScale = (toValue: number) => {
    Animated.spring(scale, {
      toValue,
      useNativeDriver: true,
      speed: 28,
      bounciness: 5,
    }).start();
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => animateScale(scaleTo)}
      onPressOut={() => animateScale(1)}
      style={[style, { transform: [{ scale }] }]}
    >
      {children}
    </AnimatedPressable>
  );
};

const ProfilScreen = () => {
  const theme = useTheme();
  const { onScroll, contentBottom } = useTabBarScrollSync();
  const {
    favorites,
    setFavorites,
    displayName,
    email,
    userId,
    syncCloudManualWithAd,
    userContentState,
    userMeta,
    refreshUserMeta,
  } = useUserContent();

  const { settingsState: settings } = useSettings();
  const { updateWorshipState } = useWorship();
  const { replaceAllReminders } = useReminders();
  const [syncing, setSyncing] = useState(false);
  const [restoring, setRestoring] = useState(false);
  // Buluta göre değişmiş (yedeklenmemiş) veri alanları
  const [changedAreas, setChangedAreas] = useState<SyncCategory[]>([]);
  const hasChanges = changedAreas.length > 0;

  const refreshChangedAreas = useCallback(() => {
    if (!userId) {
      setChangedAreas([]);
      return;
    }
    computeChangedCategories(userId)
      .then(setChangedAreas)
      .catch(() => {});
  }, [userId]);

  // Ekran her odaklandığında ve favoriler değiştiğinde yeniden hesapla
  useFocusEffect(
    useCallback(() => {
      refreshChangedAreas();
    }, [refreshChangedAreas]),
  );
  useEffect(() => {
    refreshChangedAreas();
  }, [favorites, refreshChangedAreas]);

  // userMeta'dan türetilen doğum tarihi
  const currentBirthDate =
    userMeta.birthDay && userMeta.birthMonth && userMeta.birthYear
      ? {
          day: userMeta.birthDay,
          month: userMeta.birthMonth,
          year: userMeta.birthYear,
        }
      : null;
  const gender = userMeta.gender;
  const [avatarIndex, setAvatarIndex] = useState<number | null>(null);
  const [avatarLoaded, setAvatarLoaded] = useState(false);

  // Edit state
  const [editMode, setEditMode] = useState(false);
  const [editGender, setEditGender] = useState<"erkek" | "kadın" | null>(null);
  const [editName, setEditName] = useState("");
  const [editBirthDate, setEditBirthDate] = useState<DateValue>({
    day: 1,
    month: 1,
    year: new Date().getFullYear() - 18,
  });
  const [agePickerVisible, setAgePickerVisible] = useState(false);
  const [showPasswordEdit, setShowPasswordEdit] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [editLoading, setEditLoading] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem("avatar_index").then((val) => {
      if (val !== null) setAvatarIndex(parseInt(val, 10));
      setAvatarLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (avatarLoaded && avatarIndex === null && gender !== null) {
      const defaultIdx = gender === "erkek" ? 0 : 1;
      setAvatarIndex(defaultIdx);
      AsyncStorage.setItem("avatar_index", String(defaultIdx));
    }
  }, [gender, avatarLoaded, avatarIndex]);

  const handleAvatarSelect = async (idx: number) => {
    setAvatarIndex(idx);
    await AsyncStorage.setItem("avatar_index", String(idx));
  };

  const handleProfileTypeSelect = async (
    genderValue: "erkek" | "kadın",
    avatarIdx: number,
  ) => {
    setEditGender(genderValue);
    await handleAvatarSelect(avatarIdx);
  };

  const birthDateLabel = currentBirthDate
    ? `${String(currentBirthDate.day).padStart(2, "0")} ${MONTHS[currentBirthDate.month - 1]} ${currentBirthDate.year}`
    : null;
  const profileName = displayName?.trim() || "İsimsiz Kullanıcı";
  const profileInitial = profileName.slice(0, 1).toUpperCase();
  const genderLabel =
    gender === "erkek" ? "Erkek" : gender === "kadın" ? "Kadın" : null;
  const genderIcon = gender === "erkek" ? "man" : "woman";

  const editBirthDateLabel = `${String(editBirthDate.day).padStart(2, "0")} ${MONTHS[editBirthDate.month - 1]} ${editBirthDate.year}`;

  const openEdit = () => {
    setEditName(displayName ?? "");
    setEditBirthDate(
      currentBirthDate ?? {
        day: 1,
        month: 1,
        year: new Date().getFullYear() - 18,
      },
    );
    setEditGender((gender as "erkek" | "kadın" | null) ?? null);
    setNewPassword("");
    setConfirmPassword("");
    setShowPasswordEdit(false);
    setEditMode(true);
  };

  const handleSave = async () => {
    if (!editName.trim()) {
      Toast.show({ type: "warning", text1: "İsim boş olamaz." });
      return;
    }
    if (showPasswordEdit) {
      if (newPassword.length < 6) {
        Toast.show({
          type: "warning",
          text1: "Şifre en az 6 karakter olmalı.",
        });
        return;
      }
      if (newPassword !== confirmPassword) {
        Toast.show({ type: "warning", text1: "Şifreler eşleşmiyor." });
        return;
      }
    }

    setEditLoading(true);
    const updates: any = {
      data: {
        display_name: editName.trim(),
        birth_day: editBirthDate.day,
        birth_month: editBirthDate.month,
        birth_year: editBirthDate.year,
        gender: editGender,
      },
    };
    if (showPasswordEdit) updates.password = newPassword;

    const { error } = await supabase.auth
      .updateUser(updates)
      .catch((e: Error) => ({ error: e }));
    setEditLoading(false);

    if (error) {
      Toast.show({ type: "error", text1: "Profil güncellenemedi", text2: error.message });
    } else {
      // Context'i yenile — ProfilScreen'e girmeden önce de veriler hazır olacak
      await refreshUserMeta();
      setEditMode(false);
      Toast.show({ type: "success", text1: "Profil güncellendi ✓" });
    }
  };

  const kazaStats = useKazaStats();
  const kazaProgress = kazaStats
    ? Math.min(
        100,
        Math.round(
          (kazaStats.totalDone / Math.max(1, kazaStats.totalObligated)) * 100,
        ),
      )
    : 0;

  const stats = useMemo(() => {
    let suraCount = 0;
    let ayahCount = 0;
    let aiCount = 0;
    let hadithCount = 0;
    (favorites || []).forEach((fav) => {
      if (fav.item_type === "ayah_group" && Array.isArray(fav.content)) {
        suraCount += 1;
        ayahCount += fav.content.length;
      } else if (fav.item_type === "chatbot") {
        aiCount += 1;
      } else if (fav.item_type === "hadith") {
        hadithCount += 1;
      }
    });
    return { suraCount, ayahCount, aiCount, hadithCount };
  }, [favorites]);

  const handleManualSync = async () => {
    if (syncing) return;
    setSyncing(true);
    const { ok, failed } = await syncCloudManualWithAd();
    setSyncing(false);
    refreshChangedAreas();
    if (ok) {
      Toast.show({ type: "success", text1: "Verileriniz buluta yedeklendi ✓" });
    } else {
      Toast.show({
        type: "error",
        text1: "Yedekleme tamamlanamadı",
        text2: failed.length
          ? `Yedeklenemeyen: ${failed.map((c) => c.label).join(", ")}. Bağlantınızı kontrol edip tekrar deneyin.`
          : "Lütfen tekrar deneyin.",
      });
    }
  };

  const runRestore = async () => {
    if (!userId) return;
    setRestoring(true);
    try {
      const res = await forceRestoreUserData(userId);
      // Canlı context'leri anında tazele (geri kalanlar ekran açılınca güncellenir)
      if (res.favorites) setFavorites(res.favorites);
      if (res.worship) await updateWorshipState({ worshipHistory: res.worship });
      if (res.reminders) replaceAllReminders(res.reminders as any);

      if (res.failed.length > 0) {
        Toast.show({
          type: "error",
          text1: "Bazı veriler geri yüklenemedi",
          text2: `${res.failed.map((c) => c.label).join(", ")}. Bağlantınızı kontrol edip tekrar deneyin.`,
        });
      } else if (res.restored.length > 0) {
        Toast.show({
          type: "success",
          text1: `Geri yüklendi: ${res.restored.map((c) => c.label).join(", ")}`,
        });
      } else {
        Toast.show({
          type: "warning",
          text1: "Bulutta geri yüklenecek farklı veri yok.",
        });
      }
    } catch {
      Toast.show({ type: "error", text1: "Geri yükleme başarısız oldu." });
    } finally {
      setRestoring(false);
      refreshChangedAreas();
    }
  };

  const handleRestore = () => {
    Alert.alert(
      "Buluttan Geri Yükle",
      "Buluttaki veriler cihazınıza indirilecek ve farklı olan alanların üzerine yazılacak. Devam edilsin mi?",
      [
        { text: "Vazgeç", style: "cancel" },
        { text: "Geri Yükle", style: "destructive", onPress: runRestore },
      ],
    );
  };

  const SectionHeader = ({
    icon,
    family,
    title,
  }: {
    icon: string;
    family: string;
    title: string;
  }) => (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 20,
        marginBottom: 10,
        marginTop: 8,
        gap: 8,
      }}
    >
      <View
        style={{
          width: 3,
          height: 20,
          backgroundColor: theme.accent,
          borderRadius: 2,
        }}
      />
      <IconSymbol
        family={family as any}
        name={icon as any}
        size={18}
        color={theme.accent}
      />
      <Text
        allowFontScaling={false}
        style={{
          color: theme.text.level1,
          fontWeight: "800",
          fontSize: 16,
        }}
      >
        {title}
      </Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      <RamadanPattern opacity={0.3} />
      <TabScrollMarker>
      <ScrollView
        contentContainerStyle={{ paddingBottom: Math.max(120, contentBottom) }}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        {/* ── Header ── */}
        <View
          style={{
            width: "100%",
            paddingTop: 54,
            paddingBottom: 22,
            paddingHorizontal: 18,
            //backgroundColor: `${theme.ui.level2}E6`,
            borderBottomLeftRadius: 30,
            borderBottomRightRadius: 30,
            // elevation: 10,
            marginBottom: 10,
            //borderBottomWidth: 1,
            //borderColor: `${theme.accent}22`,
          }}
        >
          <View
            style={{
              width: "100%",
              borderRadius: 24,
              padding: 14,
              backgroundColor: `${theme.ui.level1}`,
              borderWidth: 1,
              borderColor: theme.ui.level3,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 14,
                width: "100%",
              }}
            >
              <ScalePressable
                onPress={openEdit}
                scaleTo={0.95}
                style={{
                  width: 92,
                  height: 92,
                  borderRadius: 30,
                  padding: 4,
                  backgroundColor: `${theme.accent}18`,
                  borderWidth: 1,
                  borderColor: `${theme.accent}45`,
                }}
              >
                <View
                  style={{
                    flex: 1,
                    borderRadius: 26,
                    overflow: "hidden",
                    backgroundColor: theme.ui.level3,
                  }}
                >
                  {avatarIndex !== null ? (
                    <Image
                      source={AVATARS[avatarIndex]}
                      style={{ width: "100%", height: "100%" }}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={{
                        flex: 1,
                        backgroundColor: theme.accent,
                        justifyContent: "center",
                        alignItems: "center",
                      }}
                    >
                      <Text
                        allowFontScaling={false}
                        style={{
                          color: theme.ui.level1,
                          fontSize: 38,
                          fontWeight: "900",
                        }}
                      >
                        {profileInitial}
                      </Text>
                    </View>
                  )}
                </View>
                <View
                  style={{
                    position: "absolute",
                    bottom: 3,
                    right: 3,
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: theme.accent,
                    borderWidth: 2,
                    borderColor: theme.ui.level2,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <IconSymbol
                    family="MaterialIcons"
                    name="edit"
                    size={14}
                    color="#fff"
                  />
                </View>
              </ScalePressable>

              <View style={{ flex: 1, minWidth: 0 }}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text
                      allowFontScaling={false}
                      numberOfLines={1}
                      style={{
                        color: theme.text.level1,
                        fontSize: 20,
                        fontWeight: "900",
                      }}
                    >
                      {profileName}
                    </Text>
                    <Text
                      allowFontScaling={false}
                      numberOfLines={1}
                      style={{
                        color: theme.text.level4,
                        fontSize: 12,
                        fontWeight: "700",
                        marginTop: 4,
                      }}
                    >
                      {email || "E-posta bilgisi yok"}
                    </Text>
                  </View>

                  <ScalePressable
                    onPress={editMode ? () => setEditMode(false) : openEdit}
                    scaleTo={0.92}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 14,
                      backgroundColor: editMode
                        ? `${theme.error}18`
                        : `${theme.accent}18`,
                      borderWidth: 1,
                      borderColor: editMode
                        ? `${theme.error}44`
                        : `${theme.accent}44`,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <IconSymbol
                      family="MaterialIcons"
                      name={editMode ? "close" : "edit"}
                      size={18}
                      color={editMode ? theme.error : theme.accent}
                    />
                  </ScalePressable>
                </View>

                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    gap: 8,
                    marginTop: 14,
                  }}
                >
                  {birthDateLabel && (
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                        paddingHorizontal: 10,
                        paddingVertical: 7,
                        borderRadius: 999,
                        backgroundColor: `${theme.accent}12`,
                        borderWidth: 1,
                        borderColor: `${theme.accent}28`,
                      }}
                    >
                      <IconSymbol
                        family="Entypo"
                        name="cake"
                        size={13}
                        color={theme.accent}
                      />
                      <Text
                        allowFontScaling={false}
                        numberOfLines={1}
                        style={{
                          color: theme.text.level2,
                          fontSize: 11,
                          fontWeight: "800",
                        }}
                      >
                        {birthDateLabel}
                      </Text>
                    </View>
                  )}

                  {genderLabel && (
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                        paddingHorizontal: 10,
                        paddingVertical: 7,
                        borderRadius: 999,
                        backgroundColor: theme.ui.level3,
                        borderWidth: 1,
                        borderColor: theme.ui.level4,
                      }}
                    >
                      <IconSymbol
                        family="Ionicons"
                        name={genderIcon}
                        size={13}
                        color={theme.accent}
                      />
                      <Text
                        allowFontScaling={false}
                        style={{
                          color: theme.text.level2,
                          fontSize: 11,
                          fontWeight: "800",
                        }}
                      >
                        {genderLabel}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* ── Profil Düzenleme Modal ── */}
        <Modal
          visible={editMode}
          transparent
          animationType="slide"
          onRequestClose={() => setEditMode(false)}
        >
          <Pressable
            style={{
              flex: 1,
              backgroundColor: "#00000088",
              justifyContent: "flex-end",
            }}
            onPress={() => setEditMode(false)}
          >
            <Pressable
              style={{
                backgroundColor: theme.ui.level2,
                borderTopLeftRadius: 28,
                borderTopRightRadius: 28,
                paddingHorizontal: 20,
                paddingTop: 14,
                paddingBottom: 44,
                gap: 10,
                maxHeight: "92%",
              }}
              onPress={(e) => e.stopPropagation()}
            >
              {/* Handle */}
              <View
                style={{
                  width: 40,
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: theme.ui.level4,
                  alignSelf: "center",
                  marginBottom: 8,
                }}
              />

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ gap: 14, paddingBottom: 4 }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      allowFontScaling={false}
                      style={{
                        color: theme.text.level1,
                        fontWeight: "900",
                        fontSize: 20,
                      }}
                    >
                      Profili Düzenle
                    </Text>
                    <Text
                      allowFontScaling={false}
                      style={{
                        color: theme.text.level4,
                        fontWeight: "600",
                        fontSize: 12,
                        marginTop: 2,
                      }}
                    >
                      Bilgilerini ve profil görünümünü güncelle
                    </Text>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => setEditMode(false)}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 12,
                      backgroundColor: theme.ui.level3,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <IconSymbol
                      family="MaterialIcons"
                      name="close"
                      size={18}
                      color={theme.text.level3}
                    />
                  </TouchableOpacity>
                </View>

                {/* Avatar + Cinsiyet */}
                <View
                  style={{
                    backgroundColor: theme.ui.level1,
                    borderRadius: 18,
                    borderWidth: 1,
                    borderColor: theme.ui.level3,
                    padding: 10,
                    gap: 10,
                  }}
                >
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: theme.text.level4,
                      fontSize: 11,
                      fontWeight: "900",
                      letterSpacing: 0.2,
                    }}
                  >
                    PROFİL TİPİ
                  </Text>
                  <View style={{ flexDirection: "row", gap: 10 }}>
                    {[
                      {
                        genderValue: "erkek" as const,
                        label: "Erkek",
                        icon: "man" as const,
                        avatarIdx: 0,
                      },
                      {
                        genderValue: "kadın" as const,
                        label: "Kadın",
                        icon: "woman" as const,
                        avatarIdx: 1,
                      },
                    ].map((item) => {
                      const selected =
                        editGender === item.genderValue &&
                        avatarIndex === item.avatarIdx;
                      return (
                        <TouchableOpacity
                          key={item.genderValue}
                          activeOpacity={0.82}
                          onPress={() =>
                            handleProfileTypeSelect(
                              item.genderValue,
                              item.avatarIdx,
                            )
                          }
                          style={{
                            flex: 1,
                            minHeight: 92,
                            borderRadius: 16,
                            borderWidth: 1.5,
                            borderColor: selected
                              ? theme.accent
                              : theme.ui.level3,
                            backgroundColor: selected
                              ? theme.accent + "16"
                              : theme.ui.level2,
                            padding: 10,
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 10,
                          }}
                        >
                          <View
                            style={{
                              width: 54,
                              height: 54,
                              borderRadius: 27,
                              borderWidth: 2,
                              borderColor: selected
                                ? theme.accent
                                : theme.ui.level4,
                              overflow: "hidden",
                              backgroundColor: theme.ui.level3,
                            }}
                          >
                            <Image
                              source={AVATARS[item.avatarIdx]}
                              style={{ width: "100%", height: "100%" }}
                              resizeMode="cover"
                            />
                          </View>
                          <View style={{ flex: 1, gap: 4 }}>
                            <View
                              style={{
                                flexDirection: "row",
                                alignItems: "center",
                                gap: 5,
                              }}
                            >
                              <IconSymbol
                                family="Ionicons"
                                name={item.icon}
                                size={15}
                                color={
                                  selected ? theme.accent : theme.text.level4
                                }
                              />
                              <Text
                                allowFontScaling={false}
                                style={{
                                  color: selected
                                    ? theme.text.level1
                                    : theme.text.level3,
                                  fontSize: 13,
                                  fontWeight: "900",
                                }}
                              >
                                {item.label}
                              </Text>
                            </View>
                            <Text
                              allowFontScaling={false}
                              numberOfLines={1}
                              style={{
                                color: selected
                                  ? theme.accent
                                  : theme.text.level5,
                                fontSize: 10,
                                fontWeight: "700",
                              }}
                            >
                              {selected ? "Seçili profil" : "Dokun ve seç"}
                            </Text>
                          </View>
                          {selected && (
                            <View
                              style={{
                                width: 20,
                                height: 20,
                                borderRadius: 10,
                                backgroundColor: theme.accent,
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              <IconSymbol
                                family="Ionicons"
                                name="checkmark"
                                size={13}
                                color="#fff"
                              />
                            </View>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* İsim */}
                <View
                  style={{
                    borderWidth: 1,
                    borderColor: theme.ui.level3,
                    borderRadius: 16,
                    paddingHorizontal: 14,
                    backgroundColor: theme.ui.level3,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <IconSymbol
                    family="Ionicons"
                    name="person-outline"
                    size={18}
                    color={theme.text.level4}
                  />
                  <TextInput
                    allowFontScaling={false}
                    style={{
                      flex: 1,
                      paddingVertical: 13,
                      color: theme.text.level1,
                      fontSize: 15,
                      fontWeight: "700",
                    }}
                    placeholder="İsim"
                    placeholderTextColor={theme.text.level4}
                    value={editName}
                    onChangeText={setEditName}
                  />
                </View>

                {/* Doğum Tarihi Seçici */}
                <TouchableOpacity
                  style={{
                    borderWidth: 1,
                    borderColor: theme.ui.level3,
                    borderRadius: 16,
                    paddingVertical: 13,
                    paddingHorizontal: 14,
                    backgroundColor: theme.ui.level3,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                  }}
                  onPress={() => setAgePickerVisible(true)}
                  activeOpacity={0.8}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                      flex: 1,
                    }}
                  >
                    <IconSymbol
                      family="Entypo"
                      name="cake"
                      size={18}
                      color={theme.text.level4}
                    />
                    <Text
                      allowFontScaling={false}
                      style={{
                        color: theme.text.level4,
                        fontSize: 14,
                        fontWeight: "700",
                      }}
                    >
                      Doğum Tarihi
                    </Text>
                  </View>
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: theme.accent,
                      fontSize: 14,
                      fontWeight: "900",
                      letterSpacing: -0.3,
                    }}
                  >
                    {editBirthDateLabel}
                  </Text>
                </TouchableOpacity>

                {/* Şifre toggle */}
                <TouchableOpacity
                  onPress={() => setShowPasswordEdit((v) => !v)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    paddingVertical: 10,
                    paddingHorizontal: 16,
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: showPasswordEdit
                      ? theme.warning
                      : theme.ui.level3,
                    backgroundColor: showPasswordEdit
                      ? theme.warning + "15"
                      : theme.ui.level3,
                  }}
                >
                  <IconSymbol
                    family="MaterialIcons"
                    name="lock"
                    size={16}
                    color={showPasswordEdit ? theme.warning : theme.text.level3}
                  />
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: showPasswordEdit
                        ? theme.warning
                        : theme.text.level3,
                      fontSize: 13,
                      fontWeight: "800",
                    }}
                  >
                    {showPasswordEdit
                      ? "Şifre değişikliğini iptal et"
                      : "Şifreyi de değiştir"}
                  </Text>
                </TouchableOpacity>

                {showPasswordEdit && (
                  <>
                    <TextInput
                      allowFontScaling={false}
                      style={{
                        borderWidth: 1,
                        borderColor: theme.warning,
                        borderRadius: 16,
                        paddingVertical: 12,
                        paddingHorizontal: 16,
                        color: theme.text.level1,
                        backgroundColor: theme.ui.level3,
                        fontSize: 15,
                        fontWeight: "700",
                      }}
                      placeholder="Yeni Şifre"
                      placeholderTextColor={theme.text.level4}
                      secureTextEntry
                      value={newPassword}
                      onChangeText={setNewPassword}
                    />
                    <TextInput
                      allowFontScaling={false}
                      style={{
                        borderWidth: 1,
                        borderColor:
                          confirmPassword === ""
                            ? theme.warning
                            : confirmPassword === newPassword
                              ? theme.success
                              : theme.error,
                        borderRadius: 16,
                        paddingVertical: 12,
                        paddingHorizontal: 16,
                        color: theme.text.level1,
                        backgroundColor: theme.ui.level3,
                        fontSize: 15,
                        fontWeight: "700",
                      }}
                      placeholder="Yeni Şifre Tekrar"
                      placeholderTextColor={theme.text.level4}
                      secureTextEntry
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                    />
                  </>
                )}

                {/* Kaydet */}
                <TouchableOpacity
                  onPress={handleSave}
                  disabled={editLoading}
                  style={{
                    backgroundColor: theme.accent,
                    borderRadius: 16,
                    paddingVertical: 14,
                    alignItems: "center",
                    marginTop: 2,
                    shadowColor: theme.accent,
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.22,
                    shadowRadius: 8,
                    elevation: 4,
                  }}
                >
                  {editLoading ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text
                      allowFontScaling={false}
                      style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}
                    >
                      Kaydet
                    </Text>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </Pressable>
          </Pressable>

          {/* Yaş Picker */}
          <AgePickerModal
            visible={agePickerVisible}
            value={editBirthDate}
            onConfirm={(date) => {
              setEditBirthDate(date);
              setAgePickerVisible(false);
            }}
            onClose={() => setAgePickerVisible(false)}
            theme={theme}
          />
        </Modal>

        {/* ── Bulut Senkronizasyon ── */}
        {Boolean(userId) && (
          <>
            <SectionHeader
              icon="cloud-upload"
              family="Ionicons"
              title="Veri Senkronizasyonu"
            />
            <View style={{ alignItems: "center", marginTop: 10 }}>
              <TouchableOpacity
                onPress={handleManualSync}
                disabled={syncing}
                style={{
                  width: "90%",
                  backgroundColor: hasChanges
                    ? `${theme.error}1E`
                    : `${theme.success}1E`,
                  padding: 12,
                  borderRadius: 15,
                  borderWidth: 1,
                  borderColor: hasChanges ? theme.error : theme.success,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    flex: 1,
                  }}
                >
                  <IconSymbol
                    family="Ionicons"
                    name={hasChanges ? "cloud-upload" : "cloud-done"}
                    size={24}
                    color={hasChanges ? theme.error : theme.success}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      allowFontScaling={false}
                      style={{
                        color: hasChanges ? theme.error : theme.success,
                        fontWeight: "bold",
                        fontSize: 14,
                      }}
                    >
                      {hasChanges
                        ? "Buluta Yedeklenmemiş Veriler Var!"
                        : "Tüm Veriler Buluta Yedeklendi!"}
                    </Text>
                    {/* Değişiklik varsa yalnızca başlık gösterilir; detay alt
                        kısımdaki çiplerde. Senkronken açıklama satırı kalır. */}
                    {!hasChanges && (
                      <Text
                        allowFontScaling={false}
                        style={{
                          color: theme.success,
                          fontSize: 11,
                          opacity: 0.7,
                        }}
                      >
                        Tebrikler! Verileriniz güvende
                      </Text>
                    )}
                  </View>
                </View>
                {syncing ? (
                  <ActivityIndicator
                    color={hasChanges ? theme.error : theme.success}
                    size="small"
                  />
                ) : (
                  <IconSymbol
                    family="Ionicons"
                    name={hasChanges ? "play-circle" : "checkmark-done-circle"}
                    size={28}
                    color={hasChanges ? theme.error : theme.success}
                  />
                )}
              </TouchableOpacity>

              {/* Değişen alanlar — çip olarak (Hadis, Namaz Takibi, ...) */}
              {hasChanges && (
                <View
                  style={{
                    width: "90%",
                    flexDirection: "row",
                    flexWrap: "wrap",
                    gap: 8,
                    marginTop: 10,
                  }}
                >
                  {changedAreas.map((area) => (
                    <View
                      key={area.key}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 5,
                        backgroundColor: `${theme.error}1A`,
                        borderWidth: 1,
                        borderColor: `${theme.error}66`,
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: 999,
                      }}
                    >
                      <View
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: theme.error,
                        }}
                      />
                      <Text
                        allowFontScaling={false}
                        style={{
                          color: theme.error,
                          fontSize: 12,
                          fontWeight: "600",
                        }}
                      >
                        {area.label}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {/* ── Buluttan Geri Yükle ── */}
              <TouchableOpacity
                onPress={handleRestore}
                disabled={restoring || syncing}
                style={{
                  width: "90%",
                  marginTop: 10,
                  backgroundColor: `${theme.accent}14`,
                  padding: 12,
                  borderRadius: 15,
                  borderWidth: 1,
                  borderColor: `${theme.accent}66`,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  opacity: restoring || syncing ? 0.6 : 1,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    flex: 1,
                  }}
                >
                  <IconSymbol
                    family="Ionicons"
                    name="cloud-download"
                    size={24}
                    color={theme.accent}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      allowFontScaling={false}
                      style={{
                        color: theme.accent,
                        fontWeight: "bold",
                        fontSize: 14,
                      }}
                    >
                      Buluttan Geri Yükle
                    </Text>
                    <Text
                      allowFontScaling={false}
                      style={{ color: theme.accent, fontSize: 11, opacity: 0.7 }}
                    >
                      Yeni cihaz / yeniden kurulum sonrası verilerini indir
                    </Text>
                  </View>
                </View>
                {restoring ? (
                  <ActivityIndicator color={theme.accent} size="small" />
                ) : (
                  <IconSymbol
                    family="Ionicons"
                    name="download-outline"
                    size={28}
                    color={theme.accent}
                  />
                )}
              </TouchableOpacity>
            </View>
          </>
        )}
        {/* ── Favorilerim ── */}
        <SectionHeader icon="heart" family="Ionicons" title="Favorilerim" />
        <View
          style={{
            justifyContent: "center",
            alignItems: "center",
            width: "100%",
            paddingBottom: 15,
          }}
        >
          <ScalePressable
            onPress={() => router.push("../screens/Profile/Favorites")}
            style={{
              width: "90%",
              backgroundColor: theme.ui.level2,
              padding: 12,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: theme.ui.level4,
              elevation: 4,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 15,
              }}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
              >
                <IconSymbol
                  family="Ionicons"
                  name="heart"
                  size={24}
                  color={theme.error}
                />
                <Text
                  allowFontScaling={false}
                  style={{
                    fontSize: 18,
                    fontWeight: "bold",
                    color: theme.accent,
                  }}
                >
                  Favorilerim
                </Text>
              </View>
              <IconSymbol
                family="Ionicons"
                name="chevron-forward"
                size={20}
                color={theme.accent}
              />
            </View>

            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                backgroundColor: theme.ui.level1,
                padding: 6,
                borderRadius: 15,
              }}
            >
              {[
                {
                  label: "Sure",
                  value: stats.suraCount,
                  color: theme.brand.cyan,
                },
                { label: "Ayet", value: stats.ayahCount, color: theme.success },
                { label: "Hadis", value: stats.hadithCount, color: theme.brand.gold },
                { label: "Sohbet", value: stats.aiCount, color: theme.warning },
              ].map((item, idx) => (
                <React.Fragment key={item.label}>
                  {idx > 0 && (
                    <View
                      style={{ width: 1, backgroundColor: theme.ui.level2 }}
                    />
                  )}
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "center",
                      alignItems: "center",
                      gap: 10,
                      flex: 1,
                    }}
                  >
                    <Text
                      allowFontScaling={false}
                      style={{
                        color: theme.text.level4,
                        fontSize: 11,
                        marginTop: 4,
                      }}
                    >
                      {item.label}
                    </Text>
                    <Text
                      allowFontScaling={false}
                      style={{
                        color: item.color,
                        fontSize: 18,
                        fontWeight: "bold",
                      }}
                    >
                      {item.value}
                    </Text>
                  </View>
                </React.Fragment>
              ))}
            </View>
          </ScalePressable>
        </View>

        {/* ── Dua İsteklerim ── */}
        <SectionHeader
          icon="hands-praying"
          family="FontAwesome6"
          title="Dua İsteklerim"
        />
        <View
          style={{
            justifyContent: "center",
            alignItems: "center",
            width: "100%",
            paddingBottom: 15,
          }}
        >
          <ScalePressable
            onPress={() => router.push("../screens/Profile/PrayerRequestsScreen")}
            style={{
              width: "90%",
              backgroundColor: theme.ui.level2,
              padding: 14,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: theme.ui.level4,
              elevation: 4,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}
              >
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 14,
                    backgroundColor: `${theme.accent}18`,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <IconSymbol
                    family="FontAwesome6"
                    name="hands-praying"
                    size={18}
                    color={theme.accent}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    allowFontScaling={false}
                    style={{
                      fontSize: 17,
                      fontWeight: "bold",
                      color: theme.text.level1,
                    }}
                  >
                    Dua İsteklerini Yönet
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={{
                      fontSize: 12,
                      color: theme.text.level5,
                      marginTop: 3,
                    }}
                  >
                    Yayınladığın istekleri düzenle veya sil
                  </Text>
                </View>
              </View>
              <IconSymbol
                family="Ionicons"
                name="chevron-forward"
                size={20}
                color={theme.accent}
              />
            </View>
          </ScalePressable>
        </View>

        {/* ── Kaza Namaz Kartı ── */}
        {kazaStats && (
          <SectionHeader
            icon="mosque"
            family="FontAwesome6"
            title="Namaz Takibi"
          />
        )}
        {kazaStats && (
          <View style={{ paddingHorizontal: 20, marginBottom: 12 }}>
            <View
              style={{
                backgroundColor: theme.ui.level2,
                borderRadius: 18,
                padding: 14,
                borderWidth: 1,
                borderColor: theme.ui.level3,
                elevation: 2,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.06,
                shadowRadius: 4,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  marginBottom: 12,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    flex: 1,
                  }}
                >
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 11,
                      backgroundColor: theme.accent + "18",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <IconSymbol
                      family="FontAwesome6"
                      name="mosque"
                      size={15}
                      color={theme.accent}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      allowFontScaling={false}
                      style={{
                        color: theme.text.level1,
                        fontWeight: "900",
                        fontSize: 14,
                      }}
                    >
                      Kaza Namazı
                    </Text>
                    <Text
                      allowFontScaling={false}
                      style={{
                        color: theme.text.level5,
                        fontSize: 10,
                        marginTop: 1,
                      }}
                    >
                      {settings.kazaFarzAge} yaşından itibaren
                    </Text>
                  </View>
                </View>

                <View
                  style={{
                    alignItems: "flex-end",
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    borderRadius: 13,
                    backgroundColor:
                      kazaStats.kaza === 0
                        ? theme.success + "14"
                        : theme.error + "12",
                  }}
                >
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: kazaStats.kaza === 0 ? theme.success : theme.error,
                      fontSize: 18,
                      fontWeight: "900",
                      letterSpacing: -0.5,
                    }}
                  >
                    {kazaStats.kaza.toLocaleString("tr-TR")}
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: kazaStats.kaza === 0 ? theme.success : theme.error,
                      fontSize: 9,
                      fontWeight: "800",
                      marginTop: -1,
                    }}
                  >
                    {kazaStats.kaza === 0 ? "tamam" : "kaza"}
                  </Text>
                </View>
              </View>

              <View style={{ marginBottom: 10 }}>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 6,
                  }}
                >
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: theme.text.level4,
                      fontSize: 11,
                      fontWeight: "700",
                    }}
                  >
                    Tamamlanma
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: theme.text.level2,
                      fontSize: 11,
                      fontWeight: "900",
                    }}
                  >
                    %{kazaProgress}
                  </Text>
                </View>
                <View
                  style={{
                    height: 6,
                    backgroundColor: theme.ui.level3,
                    borderRadius: 4,
                    overflow: "hidden",
                  }}
                >
                  <View
                    style={{
                      height: "100%",
                      borderRadius: 4,
                      backgroundColor:
                        kazaStats.kaza === 0 ? theme.success : theme.accent,
                      width: `${kazaProgress}%` as any,
                    }}
                  />
                </View>
              </View>

              <View
                style={{
                  flexDirection: "row",
                  gap: 8,
                }}
              >
                {[
                  {
                    label: "Kılınan",
                    value: kazaStats.totalDone.toLocaleString("tr-TR"),
                    color: theme.success,
                  },
                  {
                    label: "Toplam yükümlülük",
                    value: kazaStats.totalObligated.toLocaleString("tr-TR"),
                    color: theme.text.level2,
                  },
                ].map((item) => (
                  <View
                    key={item.label}
                    style={{
                      flex: 1,
                      borderRadius: 12,
                      paddingHorizontal: 10,
                      paddingVertical: 9,
                      backgroundColor: theme.ui.level1,
                      borderWidth: 1,
                      borderColor: theme.ui.level3,
                    }}
                  >
                    <Text
                      allowFontScaling={false}
                      numberOfLines={1}
                      style={{
                        color: theme.text.level5,
                        fontSize: 10,
                        fontWeight: "700",
                        marginBottom: 3,
                      }}
                    >
                      {item.label}
                    </Text>
                    <Text
                      allowFontScaling={false}
                      numberOfLines={1}
                      style={{
                        color: item.color,
                        fontSize: 14,
                        fontWeight: "900",
                      }}
                    >
                      {item.value}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        )}

        {/* ── Notlarım — interaktif kart ── */}
        <SectionHeader
          icon="notebook-edit-outline"
          family="MaterialCommunityIcons"
          title="Notlarım"
        />
        <NotesCard theme={theme} />

        {/* ── İstatistikler ── */}
        <SectionHeader
          icon="bar-chart"
          family="Ionicons"
          title="İstatistikler"
        />
        <View style={{ marginBottom: 28 }}>
          <StatsScreen />
        </View>
      </ScrollView>
      </TabScrollMarker>
    </View>
  );
};

export default ProfilScreen;
