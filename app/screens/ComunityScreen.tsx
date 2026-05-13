import RamadanPattern from "@/components/RamadanPattern";
import { useSettings } from "@/context/SettingsContext";
import { supabase } from "@/database/supabase";
import { useTheme } from "@/hooks/useTheme";
import { Entypo, FontAwesome5, Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import React, { useEffect, useRef, useState } from "react";
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

// ─── Tipler ──────────────────────────────────────────────
interface PrayerRequest {
  id: string;
  content: string;
  user_id: string;
  prayer_count: number;
  target_count: number;
  category: string;
  created_at: string;
  language: string;
}

const CATEGORIES = [
  "Genel",
  "Şehitler",
  "Hastalık & Şifa",
  "Sınav & Başarı",
  "İş & Rızık",
  "Borçtan Kurtulma",
  "Evlilik & Hayırlı Yuva",
  "Aile Huzuru",
  "Çocuk & Nesil",
  "Tövbe & Mağfiret",
  "Huzur & Sabır",
  "Kötü Alışkanlıklar",
  "Vefat Edenler",
  "Ümmet & Mazlumlar",
  "Hidayet Talebi",
];
const TARGET_VALUES = [1, 10, 100, 1000, 10000];

const CATEGORY_COLORS: Record<string, string> = {
  Genel: "#6366f1",
  Şehitler: "#ef4444",
  "Hastalık & Şifa": "#10b981",
  "Sınav & Başarı": "#f59e0b",
  "İş & Rızık": "#3b82f6",
  "Borçtan Kurtulma": "#8b5cf6",
  "Evlilik & Hayırlı Yuva": "#ec4899",
  "Aile Huzuru": "#14b8a6",
  "Çocuk & Nesil": "#f97316",
  "Tövbe & Mağfiret": "#a855f7",
  "Huzur & Sabır": "#06b6d4",
  "Kötü Alışkanlıklar": "#64748b",
  "Vefat Edenler": "#475569",
  "Ümmet & Mazlumlar": "#dc2626",
  "Hidayet Talebi": "#059669",
};

// ─── ComunityScreen ──────────────────────────────────────
const ComunityScreen = () => {
  const { settingsState } = useSettings();
  const appLanguage = settingsState.language;
  const theme = useTheme();

  const [requests, setRequests] = useState<PrayerRequest[]>([]);
  const [content, setContent] = useState("");
  const [targetCount, setTargetCount] = useState(10);
  const [selectedCategory, setSelectedCategory] = useState("Genel");
  const [filterCategory, setFilterCategory] = useState("Tümü");

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [userPrayedIds, setUserPrayedIds] = useState<string[]>([]);
  const [userReportedIds, setUserReportedIds] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [inputFocused, setInputFocused] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [modalConfig, setModalConfig] = useState({
    title: "",
    message: "",
    type: "",
    onConfirm: () => {},
  });

  const inputRef = useRef<TextInput>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    getUser();
  }, []);
  useEffect(() => {
    fetchRequests();
  }, [filterCategory, appLanguage]);

  const getUser = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setCurrentUserId(user?.id ?? null);
    if (user) {
      fetchUserPrayedList(user.id);
      fetchUserReportedList(user.id);
    }
  };

  const fetchUserPrayedList = async (userId: string) => {
    const { data } = await supabase
      .from("prayers_given")
      .select("request_id")
      .eq("user_id", userId);
    setUserPrayedIds(data?.map((p: any) => p.request_id) || []);
  };

  const fetchUserReportedList = async (userId: string) => {
    const { data } = await supabase
      .from("reports_given")
      .select("request_id")
      .eq("user_id", userId);
    setUserReportedIds(data?.map((p: any) => p.request_id) || []);
  };

  const fetchRequests = async () => {
    let query = supabase
      .from("prayer_requests")
      .select("*")
      .eq("language", appLanguage)
      .order("created_at", { ascending: false });
    if (filterCategory !== "Tümü") query = query.eq("category", filterCategory);
    const { data, error } = await query;
    if (!error && data) {
      setRequests(
        data.filter((r: PrayerRequest) => r.prayer_count < r.target_count),
      );
    }
  };

  const handleCancel = () => {
    setContent("");
    setTargetCount(10);
    setSelectedCategory("Genel");
    setEditingId(null);
    setInputFocused(false);
    Keyboard.dismiss();
    inputRef.current?.blur();
  };

  const handleSubmit = async () => {
    if (!content.trim()) return;
    if (editingId) {
      const { error } = await supabase
        .from("prayer_requests")
        .update({
          content,
          target_count: targetCount,
          category: selectedCategory,
        })
        .eq("id", editingId);
      if (!error) {
        handleCancel();
        fetchRequests();
        Toast.show({ type: "success", text1: "Dua isteği güncellendi." });
      }
    } else {
      const { error } = await supabase.from("prayer_requests").insert([
        {
          content,
          user_id: currentUserId,
          target_count: targetCount,
          category: selectedCategory,
          language: appLanguage,
        },
      ]);
      if (!error) {
        handleCancel();
        fetchRequests();
        Toast.show({ type: "success", text1: "Dua isteği paylaşıldı." });
      }
    }
  };

  const handleEditPress = (item: PrayerRequest) => {
    setContent(item.content);
    setTargetCount(item.target_count);
    setSelectedCategory(item.category || "Genel");
    setEditingId(item.id);
    setInputFocused(true);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handlePray = async (requestId: string) => {
    const { error } = await supabase
      .from("prayers_given")
      .insert([{ request_id: requestId, user_id: currentUserId }]);
    if (!error) {
      setUserPrayedIds([...userPrayedIds, requestId]);
      fetchRequests();
      Toast.show({ type: "success", text1: "Dua ettiniz, Allah kabul etsin." });
    }
  };

  const handleDeletePress = (id: string) => {
    setModalConfig({
      title: "Emin Misin?",
      message: "Bu dua isteğini silmek istediğine emin misin?",
      type: "delete",
      onConfirm: async () => {
        const { error } = await supabase
          .from("prayer_requests")
          .delete()
          .eq("id", id);
        if (!error) {
          fetchRequests();
          Toast.show({ type: "success", text1: "Dua isteği silindi." });
        }
        setModalVisible(false);
      },
    });
    setModalVisible(true);
  };

  const showReportMenu = (item: PrayerRequest) => {
    if (userReportedIds.includes(item.id)) {
      Toast.show({ type: "warning", text1: "Bu duayı zaten şikayet ettiniz." });
      return;
    }
    setModalConfig({
      title: "Şikayet Et",
      message: "Bu içeriği uygunsuz olduğu için şikayet etmek istiyor musun?",
      type: "report",
      onConfirm: async () => {
        const { error } = await supabase
          .from("reports_given")
          .insert([{ request_id: item.id, user_id: currentUserId }]);
        if (!error) {
          setUserReportedIds([...userReportedIds, item.id]);
          fetchRequests();
          Toast.show({ type: "success", text1: "Şikayetiniz alındı." });
        }
        setModalVisible(false);
      },
    });
    setModalVisible(true);
  };

  const catColor = (cat: string) => CATEGORY_COLORS[cat] || "#6366f1";

  // ─── Kart render ─────────────────────────────────────
  const renderItem = ({ item }: { item: PrayerRequest }) => {
    const isOwner = item.user_id === currentUserId;
    const hasPrayed = userPrayedIds.includes(item.id);
    const accentColor = catColor(item.category);
    const progress = Math.min(item.prayer_count / item.target_count, 1);
    const timeAgo = (() => {
      const diff = (Date.now() - new Date(item.created_at).getTime()) / 1000;
      if (diff < 60) return "az önce";
      if (diff < 3600) return `${Math.floor(diff / 60)} dk`;
      if (diff < 86400) return `${Math.floor(diff / 3600)} sa`;
      return `${Math.floor(diff / 86400)} gün`;
    })();

    return (
      <View
        style={[
          styles.card,
          { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 },
        ]}
      >
        {/* Sol renk çizgisi */}
        <View style={[styles.cardAccent, { backgroundColor: accentColor }]} />

        <View style={styles.cardBody}>
          {/* Üst satır: kategori + sahiplik + zaman */}
          <View style={styles.cardTopRow}>
            <View
              style={[
                styles.categoryPill,
                { backgroundColor: `${accentColor}20` },
              ]}
            >
              <View
                style={[styles.categoryDot, { backgroundColor: accentColor }]}
              />
              <Text
                allowFontScaling={false}
                style={[styles.categoryPillText, { color: accentColor }]}
              >
                {item.category || "Genel"}
              </Text>
            </View>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              {isOwner && (
                <View
                  style={[
                    styles.ownerBadge,
                    { backgroundColor: `${theme.success}20` },
                  ]}
                >
                  <Text
                    allowFontScaling={false}
                    style={[styles.ownerBadgeText, { color: theme.success }]}
                  >
                    Benim
                  </Text>
                </View>
              )}
              <Text
                allowFontScaling={false}
                style={[styles.timeText, { color: theme.text.level5 }]}
              >
                {timeAgo}
              </Text>
              {!isOwner && (
                <TouchableOpacity
                  onPress={() => showReportMenu(item)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Entypo
                    name="dots-three-vertical"
                    size={14}
                    color={theme.text.level5}
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* İçerik */}
          <Text
            allowFontScaling={false}
            style={[styles.cardText, { color: theme.text.level1 }]}
          >
            {item.content}
          </Text>

          {/* İlerleme çubuğu */}
          <View style={styles.progressSection}>
            <View
              style={[
                styles.progressTrack,
                { backgroundColor: theme.ui.level3 },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  { width: `${progress * 100}%`, backgroundColor: accentColor },
                ]}
              />
            </View>
            <Text
              allowFontScaling={false}
              style={[styles.progressLabel, { color: theme.text.level4 }]}
            >
              🤲 {item.prayer_count} / {item.target_count}
            </Text>
          </View>

          {/* Alt aksiyonlar */}
          <View style={styles.cardActions}>
            {isOwner ? (
              <View style={styles.ownerActions}>
                <TouchableOpacity
                  style={[
                    styles.actionBtn,
                    {
                      backgroundColor: `${theme.success}18`,
                      borderColor: `${theme.success}40`,
                    },
                  ]}
                  onPress={() => handleEditPress(item)}
                >
                  <Ionicons name="pencil" size={14} color={theme.success} />
                  <Text
                    allowFontScaling={false}
                    style={[styles.actionBtnText, { color: theme.success }]}
                  >
                    Düzenle
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.actionBtn,
                    {
                      backgroundColor: `${theme.error}18`,
                      borderColor: `${theme.error}40`,
                    },
                  ]}
                  onPress={() => handleDeletePress(item.id)}
                >
                  <Ionicons name="trash" size={14} color={theme.error} />
                  <Text
                    allowFontScaling={false}
                    style={[styles.actionBtnText, { color: theme.error }]}
                  >
                    Sil
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[
                  styles.prayBtn,
                  hasPrayed
                    ? {
                        backgroundColor: theme.ui.level3,
                        borderColor: theme.ui.level4,
                      }
                    : { backgroundColor: accentColor },
                ]}
                onPress={() => !hasPrayed && handlePray(item.id)}
                disabled={hasPrayed}
                activeOpacity={0.8}
              >
                <FontAwesome5
                  name={hasPrayed ? "check" : "praying-hands"}
                  size={13}
                  color={hasPrayed ? theme.text.level4 : "#fff"}
                />
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.prayBtnText,
                    { color: hasPrayed ? theme.text.level4 : "#fff" },
                  ]}
                >
                  {hasPrayed ? "Dua Edildi" : "Dua Et"}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.ui.level1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <RamadanPattern opacity={0.08} />

        {/* ── Header ── */}
        <View style={[styles.header, { borderBottomColor: theme.ui.level3 }]}>
          <View>
            <Text
              allowFontScaling={false}
              style={[styles.headerTitle, { color: theme.text.level1 }]}
            >
              Dua Topluluğu
            </Text>
            <Text
              allowFontScaling={false}
              style={[styles.headerSub, { color: theme.text.level4 }]}
            >
              {requests.length > 0
                ? `${requests.length} aktif dua isteği`
                : "Dualar yükleniyor..."}
            </Text>
          </View>
          <View
            style={[
              styles.headerBadge,
              {
                backgroundColor: `${theme.accent}18`,
                borderColor: `${theme.accent}30`,
              },
            ]}
          >
            <FontAwesome5 name="praying-hands" size={16} color={theme.accent} />
          </View>
        </View>

        {/* ── Kategori filtre ── */}
        <View style={{ marginBottom: 8 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: 14,
              gap: 7,
              paddingVertical: 6,
            }}
          >
            {["Tümü", ...CATEGORIES].map((cat) => {
              const isActive = filterCategory === cat;
              const color = cat === "Tümü" ? theme.accent : catColor(cat);
              return (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setFilterCategory(cat)}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: isActive ? color : theme.ui.level2,
                      borderColor: isActive ? color : theme.ui.level3,
                    },
                  ]}
                  activeOpacity={0.75}
                >
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.filterChipText,
                      { color: isActive ? "#fff" : theme.text.level3 },
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* ── Liste ── */}
        <FlatList
          data={requests}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{
            paddingHorizontal: 14,
            paddingBottom: 16,
            gap: 10,
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <FontAwesome5
                name="praying-hands"
                size={40}
                color={theme.text.level5}
              />
              <Text
                allowFontScaling={false}
                style={[styles.emptyText, { color: theme.text.level5 }]}
              >
                Bu kategoride dua isteği yok
              </Text>
            </View>
          }
        />
      </SafeAreaView>

      {/* ── Alt Input Çubuğu (SafeAreaView dışında, klavyenin hemen üstünde) ── */}
      <View
        style={[
          styles.inputBar,
          {
            backgroundColor: theme.ui.level2,
            borderTopColor: theme.ui.level3,
            paddingBottom: insets.bottom || 10,
          },
        ]}
      >
        {/* Genişletilmiş mod: kategori + hedef */}
        {inputFocused && (
          <View style={{ paddingBottom: 8 }}>
            {/* Kategori seçici */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="always"
              contentContainerStyle={{
                gap: 6,
                paddingVertical: 4,
                paddingHorizontal: 2,
              }}
              style={{ flexGrow: 0 }}
            >
              {CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat;
                const color = catColor(cat);
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setSelectedCategory(cat)}
                    style={[
                      styles.catOption,
                      {
                        backgroundColor: isSelected ? color : theme.ui.level3,
                        borderColor: isSelected ? color : "transparent",
                      },
                    ]}
                  >
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.catOptionText,
                        { color: isSelected ? "#fff" : theme.text.level4 },
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Hedef slider */}
            <View style={styles.sliderRow}>
              <Text
                allowFontScaling={false}
                style={[styles.sliderLabel, { color: theme.text.level4 }]}
              >
                Hedef:
              </Text>
              <Text
                allowFontScaling={false}
                style={[styles.sliderValue, { color: theme.accent }]}
              >
                {targetCount} dua
              </Text>
              <Slider
                style={{ flex: 1, height: 34 }}
                minimumValue={0}
                maximumValue={TARGET_VALUES.length - 1}
                step={1}
                value={
                  TARGET_VALUES.indexOf(targetCount) !== -1
                    ? TARGET_VALUES.indexOf(targetCount)
                    : 1
                }
                onValueChange={(i) =>
                  setTargetCount(TARGET_VALUES[Math.round(i)])
                }
                minimumTrackTintColor={theme.accent}
                maximumTrackTintColor={theme.ui.level3}
                thumbTintColor={theme.accent}
              />
            </View>
          </View>
        )}

        {/* Input satırı (her zaman görünür) */}
        <View style={[styles.inputRow, { backgroundColor: theme.ui.level3 }]}>
          {inputFocused && (
            <View
              style={[
                styles.catIndicator,
                { backgroundColor: catColor(selectedCategory) },
              ]}
            />
          )}
          <TextInput
            ref={inputRef}
            allowFontScaling={false}
            style={[styles.textInput, { color: theme.text.level1 }]}
            placeholder={editingId ? "Duanı düzenle..." : "Dua isteğini yaz..."}
            placeholderTextColor={theme.text.level5}
            value={content}
            onChangeText={setContent}
            onFocus={() => setInputFocused(true)}
            multiline
            maxLength={1000}
          />
          <View
            style={{ flexDirection: "row", gap: 6, alignItems: "flex-end" }}
          >
            {inputFocused && (
              <TouchableOpacity
                onPress={handleCancel}
                style={[
                  styles.iconBtn,
                  { backgroundColor: `${theme.error}18` },
                ]}
              >
                <Ionicons name="close" size={18} color={theme.error} />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={
                content.trim()
                  ? handleSubmit
                  : () => {
                      setInputFocused(true);
                      inputRef.current?.focus();
                    }
              }
              style={[
                styles.sendBtn,
                {
                  backgroundColor: content.trim()
                    ? theme.accent
                    : theme.ui.level4,
                  ...(editingId ? { backgroundColor: theme.success } : {}),
                },
              ]}
              activeOpacity={0.8}
            >
              <Ionicons
                name={editingId ? "checkmark" : content.trim() ? "send" : "add"}
                size={18}
                color="#fff"
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* ── Onay Modali ── */}
      <Modal
        animationType="fade"
        transparent
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.ui.level2,
                borderColor: theme.ui.level3,
              },
            ]}
          >
            <View
              style={[
                styles.modalIconWrap,
                {
                  backgroundColor:
                    modalConfig.type === "delete"
                      ? `${theme.error}18`
                      : `${theme.warning}18`,
                },
              ]}
            >
              <Ionicons
                name={
                  modalConfig.type === "delete"
                    ? "trash-outline"
                    : "warning-outline"
                }
                size={28}
                color={
                  modalConfig.type === "delete" ? theme.error : theme.warning
                }
              />
            </View>
            <Text
              allowFontScaling={false}
              style={[styles.modalTitle, { color: theme.text.level1 }]}
            >
              {modalConfig.title}
            </Text>
            <Text
              allowFontScaling={false}
              style={[styles.modalMsg, { color: theme.text.level3 }]}
            >
              {modalConfig.message}
            </Text>
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: theme.ui.level3 }]}
                onPress={() => setModalVisible(false)}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.modalBtnText, { color: theme.text.level2 }]}
                >
                  İptal
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalBtn,
                  {
                    backgroundColor:
                      modalConfig.type === "delete"
                        ? theme.error
                        : theme.warning,
                  },
                ]}
                onPress={modalConfig.onConfirm}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.modalBtnText, { color: "#fff" }]}
                >
                  {modalConfig.type === "delete" ? "Sil" : "Şikayet Et"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

export default ComunityScreen;

const styles = StyleSheet.create({
  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 22, fontWeight: "800" },
  headerSub: { fontSize: 12, marginTop: 2 },
  headerBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },

  // Filtre chip
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterChipText: { fontSize: 12, fontWeight: "600" },

  // Kart
  card: {
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    overflow: "hidden",
  },
  cardAccent: { width: 4 },
  cardBody: { flex: 1, padding: 13, gap: 8 },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  categoryPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  categoryDot: { width: 6, height: 6, borderRadius: 3 },
  categoryPillText: { fontSize: 11, fontWeight: "700" },
  ownerBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  ownerBadgeText: { fontSize: 10, fontWeight: "700" },
  timeText: { fontSize: 11 },
  cardText: { fontSize: 15, lineHeight: 22 },
  progressSection: { gap: 4 },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: { height: "100%", borderRadius: 3 },
  progressLabel: { fontSize: 11, fontWeight: "600" },
  cardActions: { flexDirection: "row", justifyContent: "flex-end" },
  ownerActions: { flexDirection: "row", gap: 8 },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  actionBtnText: { fontSize: 12, fontWeight: "600" },
  prayBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  prayBtnText: { fontSize: 13, fontWeight: "700" },

  // Boş durum
  emptyBox: { alignItems: "center", paddingTop: 80, gap: 14 },
  emptyText: { fontSize: 14, textAlign: "center" },

  // Input bar
  inputBar: {
    borderTopWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  sliderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  sliderLabel: { fontSize: 12, fontWeight: "600" },
  sliderValue: { fontSize: 12, fontWeight: "700", minWidth: 60 },
  catOption: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  catOptionText: { fontSize: 11, fontWeight: "600" },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  catIndicator: { width: 3, height: 32, borderRadius: 2, marginBottom: 2 },
  textInput: {
    flex: 1,
    fontSize: 15,
    maxHeight: 80,
    minHeight: 34,
    textAlignVertical: "center",
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalCard: {
    width: "82%",
    borderRadius: 22,
    borderWidth: 1,
    padding: 22,
    alignItems: "center",
    gap: 10,
  },
  modalIconWrap: {
    width: 58,
    height: 58,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: { fontSize: 18, fontWeight: "800" },
  modalMsg: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  modalBtns: { flexDirection: "row", gap: 10, width: "100%", marginTop: 4 },
  modalBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
  },
  modalBtnText: { fontWeight: "700", fontSize: 15 },
});
