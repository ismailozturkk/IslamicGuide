import AgePickerModal from "@/components/AgePickerModal";
import IconSymbol from "@/components/IconSymbol";
import NotesCard from "@/components/NotesCard"; // ← yeni bileşen
import RamadanPattern from "@/components/RamadanPattern";
import { useTheme } from "@/hooks/useTheme";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import StatsScreen from "../screens/Profile/StatsScreen";

import { useSettings } from "@/context/SettingsContext";
import { useUserContent } from "@/context/UserContentContext";
import { useWorship } from "@/context/WorshipContext";
import { supabase } from "@/database/supabase";
import { router } from "expo-router";
import Toast from "react-native-toast-message";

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

const ProfilScreen = () => {
  const theme = useTheme();

  const {
    favorites,
    displayName,
    email,
    syncCloudManualWithAd,
    userContentState,
  } = useUserContent();

  const { settingsState: settings } = useSettings();
  const { worshipState } = useWorship();
  const [syncing, setSyncing] = useState(false);

  const [gender, setGender] = useState<string | null>(null);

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
  const [currentBirthDate, setCurrentBirthDate] = useState<DateValue | null>(
    null,
  );

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const meta = data.user?.user_metadata;
      if (meta?.birth_day) {
        setCurrentBirthDate({
          day: meta.birth_day,
          month: meta.birth_month,
          year: meta.birth_year,
        });
      } else if (meta?.age) {
        setCurrentBirthDate({
          day: 1,
          month: 1,
          year: new Date().getFullYear() - meta.age,
        });
      }
      if (meta?.gender) setGender(meta.gender);
    });
  }, []);

  const birthDateLabel = currentBirthDate
    ? `${String(currentBirthDate.day).padStart(2, "0")} ${MONTHS[currentBirthDate.month - 1]} ${currentBirthDate.year}`
    : null;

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

    const { error } = await supabase.auth.updateUser(updates);
    setEditLoading(false);

    if (error) {
      Toast.show({ type: "error", text1: "Hata", text2: error.message });
    } else {
      setCurrentBirthDate(editBirthDate);
      if (editGender) setGender(editGender);
      setEditMode(false);
      Toast.show({ type: "success", text1: "Profil güncellendi ✓" });
    }
  };

  const kazaStats = useMemo(() => {
    if (!settings.showKazaNamaz || !currentBirthDate) return null;
    const pad = (n: number) => String(n).padStart(2, "0");
    const toKey = (d: Date) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    const farzStart = new Date(
      currentBirthDate.year + settings.kazaFarzAge,
      currentBirthDate.month - 1,
      currentBirthDate.day,
    );
    farzStart.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (farzStart > today) return { kaza: 0, totalObligated: 0, totalDone: 0 };

    const totalDays =
      Math.floor((today.getTime() - farzStart.getTime()) / 86400000) + 1;
    const totalObligated = totalDays * 5;
    const farzStartStr = toKey(farzStart);
    const todayStr = toKey(today);
    let totalDone = 0;
    Object.entries(worshipState.worshipHistory).forEach(([k, prayers]) => {
      if (k >= farzStartStr && k <= todayStr)
        totalDone += (prayers as number[]).length;
    });
    return { kaza: Math.max(0, totalObligated - totalDone), totalObligated, totalDone };
  }, [settings.showKazaNamaz, settings.kazaFarzAge, currentBirthDate, worshipState.worshipHistory]);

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

  const handleManualSync = async () => {
    setSyncing(true);
    await syncCloudManualWithAd();
    setSyncing(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      <RamadanPattern opacity={0.3} />
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        {/* ── Header ── */}
        <View
          style={{
            width: "100%",
            height: 200,
            paddingTop: 50,
            justifyContent: "center",
            alignItems: "center",
            paddingHorizontal: 20,
            backgroundColor: `${theme.ui.level2}C7`,
            borderBottomLeftRadius: 30,
            borderBottomRightRadius: 30,
            elevation: 10,
            marginBottom: 20,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingLeft: 20,
              gap: 30,
              width: "100%",
            }}
          >
            {/* Avatar */}
            <View
              style={{
                width: 80,
                height: 80,
                borderRadius: 40,
                backgroundColor: theme.accent,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Text
                allowFontScaling={false}
                style={{
                  color: theme.ui.level1,
                  fontSize: 48,
                  fontWeight: "bold",
                }}
              >
                {displayName ? displayName.slice(0, 1).toUpperCase() : "?"}
              </Text>
            </View>

            <View style={{ flex: 1 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Text
                  allowFontScaling={false}
                  style={{
                    color: theme.text.level1,
                    fontSize: 18,
                    fontWeight: "bold",
                  }}
                >
                  {displayName}
                </Text>
                <TouchableOpacity
                  onPress={editMode ? () => setEditMode(false) : openEdit}
                  style={{
                    padding: 6,
                    borderRadius: 10,
                    backgroundColor: editMode
                      ? theme.error + "22"
                      : theme.accent + "22",
                  }}
                >
                  <IconSymbol
                    family="MaterialIcons"
                    name={editMode ? "close" : "edit"}
                    size={18}
                    color={editMode ? theme.error : theme.accent}
                  />
                </TouchableOpacity>
              </View>
              <Text
                allowFontScaling={false}
                style={{
                  color: theme.brand.cyan,
                  fontSize: 12,
                  fontWeight: "600",
                  marginTop: 2,
                }}
              >
                {email}
              </Text>
              {birthDateLabel && (
                <Text
                  allowFontScaling={false}
                  style={{ color: theme.text.level3, fontSize: 12, marginTop: 2 }}
                >
                  🎂 {birthDateLabel}
                </Text>
              )}
              {gender && (
                <Text
                  allowFontScaling={false}
                  style={{ color: theme.text.level3, fontSize: 12, marginTop: 2 }}
                >
                  {gender === "erkek" ? "👨 Erkek" : "👩 Kadın"}
                </Text>
              )}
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
                padding: 24,
                paddingBottom: 44,
                gap: 12,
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

              <Text
                allowFontScaling={false}
                style={{
                  color: theme.text.level1,
                  fontWeight: "800",
                  fontSize: 18,
                  marginBottom: 4,
                }}
              >
                Profili Düzenle
              </Text>

              {/* İsim */}
              <TextInput
                allowFontScaling={false}
                style={{
                  borderWidth: 1,
                  borderColor: theme.accent,
                  borderRadius: 14,
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  color: theme.text.level1,
                  backgroundColor: theme.ui.level3,
                  fontSize: 15,
                }}
                placeholder="İsim"
                placeholderTextColor={theme.text.level4}
                value={editName}
                onChangeText={setEditName}
              />

              {/* Cinsiyet Seçimi */}
              <View style={{ flexDirection: "row", gap: 10 }}>
                {(["erkek", "kadın"] as const).map((g) => (
                  <TouchableOpacity
                    key={g}
                    onPress={() => setEditGender(g)}
                    activeOpacity={0.8}
                    style={{
                      flex: 1,
                      alignItems: "center",
                      justifyContent: "center",
                      paddingVertical: 12,
                      borderRadius: 14,
                      borderWidth: 2,
                      gap: 4,
                      borderColor: editGender === g ? theme.accent : theme.ui.level4,
                      backgroundColor: editGender === g ? theme.accent + "22" : theme.ui.level3,
                    }}
                  >
                    <Text style={{ fontSize: 22 }}>{g === "erkek" ? "👨" : "👩"}</Text>
                    <Text style={{
                      color: editGender === g ? theme.accent : theme.text.level4,
                      fontSize: 13,
                      fontWeight: "700",
                    }}>
                      {g === "erkek" ? "Erkek" : "Kadın"}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Doğum Tarihi Seçici */}
              <TouchableOpacity
                style={{
                  borderWidth: 1,
                  borderColor: theme.accent,
                  borderRadius: 14,
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  backgroundColor: theme.ui.level3,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
                onPress={() => setAgePickerVisible(true)}
                activeOpacity={0.8}
              >
                <Text
                  allowFontScaling={false}
                  style={{ color: theme.text.level4, fontSize: 15 }}
                >
                  Doğum Tarihi
                </Text>
                <Text
                  allowFontScaling={false}
                  style={{
                    color: theme.accent,
                    fontSize: 15,
                    fontWeight: "700",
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
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: showPasswordEdit
                    ? theme.warning
                    : theme.ui.level4,
                  backgroundColor: showPasswordEdit
                    ? theme.warning + "15"
                    : "transparent",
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
                    color: showPasswordEdit ? theme.warning : theme.text.level3,
                    fontSize: 13,
                    fontWeight: "600",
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
                      borderRadius: 14,
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      color: theme.text.level1,
                      backgroundColor: theme.ui.level3,
                      fontSize: 15,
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
                      borderRadius: 14,
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      color: theme.text.level1,
                      backgroundColor: theme.ui.level3,
                      fontSize: 15,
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
                  marginTop: 4,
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

        {/* ── Favorilerim ── */}
        <View
          style={{
            justifyContent: "center",
            alignItems: "center",
            width: "100%",
            paddingBottom: 15,
          }}
        >
          <TouchableOpacity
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
            activeOpacity={0.8}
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
          </TouchableOpacity>
        </View>

        {/* ── Kaza Namaz Kartı ── */}
        {kazaStats && (
          <View style={{ paddingHorizontal: 20, marginBottom: 12 }}>
            <View style={{
              backgroundColor: theme.ui.level2,
              borderRadius: 20,
              padding: 16,
              borderWidth: 1,
              borderColor: theme.ui.level3,
              elevation: 4,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.08,
              shadowRadius: 6,
            }}>
              {/* Başlık */}
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 }}>
                <View style={{
                  width: 38, height: 38, borderRadius: 12,
                  backgroundColor: theme.accent + "20",
                  alignItems: "center", justifyContent: "center",
                }}>
                  <IconSymbol family="FontAwesome6" name="mosque" size={18} color={theme.accent} />
                </View>
                <View>
                  <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "800", fontSize: 15 }}>
                    Kaza Namaz Takibi
                  </Text>
                  <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 11, marginTop: 1 }}>
                    {settings.kazaFarzAge} yaşından itibaren hesaplanıyor
                  </Text>
                </View>
              </View>

              {/* Büyük sayı */}
              <View style={{ alignItems: "center", marginBottom: 14 }}>
                <Text allowFontScaling={false} style={{
                  color: kazaStats.kaza === 0 ? theme.success : theme.error,
                  fontSize: 52, fontWeight: "900", letterSpacing: -2,
                }}>
                  {kazaStats.kaza.toLocaleString("tr-TR")}
                </Text>
                <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 13 }}>
                  {kazaStats.kaza === 0 ? "kaza namazın yok 🎉" : "vakit kaza namaz"}
                </Text>
              </View>

              {/* İlerleme çubuğu */}
              <View style={{ marginBottom: 12 }}>
                <View style={{
                  height: 7, backgroundColor: theme.ui.level4,
                  borderRadius: 4, overflow: "hidden", marginBottom: 4,
                }}>
                  <View style={{
                    height: "100%", borderRadius: 4,
                    backgroundColor: theme.success,
                    width: `${Math.min(100, Math.round((kazaStats.totalDone / Math.max(1, kazaStats.totalObligated)) * 100))}%` as any,
                  }} />
                </View>
                <Text allowFontScaling={false} style={{ color: theme.text.level5, fontSize: 11, textAlign: "right" }}>
                  %{Math.round((kazaStats.totalDone / Math.max(1, kazaStats.totalObligated)) * 100)} tamamlandı
                </Text>
              </View>

              {/* İstatistik satırı */}
              <View style={{
                flexDirection: "row",
                backgroundColor: theme.ui.level1,
                borderRadius: 12, padding: 10,
              }}>
                {[
                  { label: "Toplam", value: kazaStats.totalObligated.toLocaleString("tr-TR"), color: theme.text.level3 },
                  { label: "Kılınan", value: kazaStats.totalDone.toLocaleString("tr-TR"), color: theme.success },
                  { label: "Kaza", value: kazaStats.kaza.toLocaleString("tr-TR"), color: kazaStats.kaza === 0 ? theme.success : theme.error },
                ].map((item, i) => (
                  <React.Fragment key={item.label}>
                    {i > 0 && <View style={{ width: 1, backgroundColor: theme.ui.level3 }} />}
                    <View style={{ flex: 1, alignItems: "center", gap: 3 }}>
                      <Text allowFontScaling={false} style={{ color: item.color, fontSize: 14, fontWeight: "700" }}>
                        {item.value}
                      </Text>
                      <Text allowFontScaling={false} style={{ color: theme.text.level5, fontSize: 10 }}>
                        {item.label}
                      </Text>
                    </View>
                  </React.Fragment>
                ))}
              </View>
            </View>
          </View>
        )}

        {/* ── Notlarım — interaktif kart ── */}
        <NotesCard theme={theme} />

        {/* ── İstatistikler ── */}
        <View>
          <StatsScreen />
        </View>

        {/* ── Bulut Senkronizasyon ── */}
        {!userContentState.isPremium && (
          <View style={{ alignItems: "center", marginTop: 10 }}>
            <TouchableOpacity
              onPress={handleManualSync}
              disabled={syncing}
              style={{
                width: "90%",
                backgroundColor: userContentState.hasUnsyncedChanges
                  ? `${theme.error}1E`
                  : `${theme.success}1E`,
                padding: 12,
                borderRadius: 15,
                borderWidth: 1,
                borderColor: userContentState.hasUnsyncedChanges
                  ? theme.error
                  : theme.success,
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
                  name={
                    userContentState.hasUnsyncedChanges
                      ? "cloud-upload"
                      : "cloud-done"
                  }
                  size={24}
                  color={
                    userContentState.hasUnsyncedChanges
                      ? theme.error
                      : theme.success
                  }
                />
                <View style={{ flex: 1 }}>
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: userContentState.hasUnsyncedChanges
                        ? theme.error
                        : theme.success,
                      fontWeight: "bold",
                      fontSize: 14,
                    }}
                  >
                    {userContentState.hasUnsyncedChanges
                      ? "Buluta Yedeklenmemiş Veriler Var!"
                      : "Tüm Veriler Buluta Yedeklendi!"}
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: userContentState.hasUnsyncedChanges
                        ? theme.error
                        : theme.success,
                      fontSize: 11,
                      opacity: 0.7,
                    }}
                  >
                    {userContentState.hasUnsyncedChanges
                      ? "Verileriniz güvende değil, kaybetmemek için hemen yedekleyin!"
                      : "Tebrikler! Verileriniz güvende"}
                  </Text>
                </View>
              </View>
              {syncing ? (
                <ActivityIndicator
                  color={
                    userContentState.hasUnsyncedChanges
                      ? theme.error
                      : theme.success
                  }
                  size="small"
                />
              ) : (
                <IconSymbol
                  family="Ionicons"
                  name={
                    userContentState.hasUnsyncedChanges
                      ? "play-circle"
                      : "checkmark-done-circle"
                  }
                  size={28}
                  color={
                    userContentState.hasUnsyncedChanges
                      ? theme.error
                      : theme.success
                  }
                />
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

export default ProfilScreen;
