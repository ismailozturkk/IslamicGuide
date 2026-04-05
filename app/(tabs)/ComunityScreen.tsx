import RamadanPattern from "@/components/RamadanPattern";
import { useSettings } from "@/context/SettingsContext";
import { supabase } from "@/database/supabase";
import { useTheme } from "@/hooks/useTheme";
import { Entypo, FontAwesome5, Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import React, { useEffect, useState } from "react";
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
import Toast from "react-native-toast-message"; // Eklendi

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

const ComunityScreen = () => {
  const { settingsState } = useSettings();
  const appLanguage = settingsState.language;
  const theme = useTheme();

  const [requests, setRequests] = useState([]);
  const [content, setContent] = useState("");
  const [targetCount, setTargetCount] = useState(10);
  const [selectedCategory, setSelectedCategory] = useState("Genel");
  const [filterCategory, setFilterCategory] = useState("Tümü");

  const [currentUserId, setCurrentUserId] = useState(null);
  const [userPrayedIds, setUserPrayedIds] = useState([]);
  const [userReportedIds, setUserReportedIds] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [writeFocus, setWriteFocus] = useState(false);

  // --- MODAL STATE'LERİ ---
  const [modalVisible, setModalVisible] = useState(false);
  const [modalConfig, setModalConfig] = useState({
    title: "",
    message: "",
    type: "", // 'delete' veya 'report'
    onConfirm: () => {},
  });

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
    setCurrentUserId(user?.id);
    if (user) {
      fetchUserPrayedList(user.id);
      fetchUserReportedList(user.id);
    }
  };

  const fetchUserPrayedList = async (userId) => {
    const { data } = await supabase
      .from("prayers_given")
      .select("request_id")
      .eq("user_id", userId);
    setUserPrayedIds(data?.map((p) => p.request_id) || []);
  };

  const fetchUserReportedList = async (userId) => {
    const { data } = await supabase
      .from("reports_given")
      .select("request_id")
      .eq("user_id", userId);
    setUserReportedIds(data?.map((p) => p.request_id) || []);
  };

  const fetchRequests = async () => {
    let query = supabase
      .from("prayer_requests")
      .select("*")
      .eq("language", appLanguage)
      .order("created_at", { ascending: false });
    if (filterCategory !== "Tümü") {
      query = query.eq("category", filterCategory);
    }
    const { data, error } = await query;
    if (!error && data) {
      const activeRequests = data.filter(
        (req) => req.prayer_count < req.target_count,
      );
      setRequests(activeRequests);
    }
  };

  const handleMinimize = () => {
    setWriteFocus(false);
    Keyboard.dismiss();
  };

  const handleCancel = () => {
    setContent("");
    setTargetCount(10);
    setSelectedCategory("Genel");
    setEditingId(null);
    setWriteFocus(false);
    Keyboard.dismiss();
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
        Toast.show({ type: "success", text1: `Dua isteği güncellendi.` });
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
        Toast.show({ type: "success", text1: `Dua isteği paylaşıldı.` });
      }
    }
  };

  const handleEditPress = (item) => {
    setContent(item.content);
    setTargetCount(item.target_count);
    setSelectedCategory(item.category || "Genel");
    setEditingId(item.id);
    setWriteFocus(true);
  };

  const handlePray = async (requestId) => {
    const { error } = await supabase
      .from("prayers_given")
      .insert([{ request_id: requestId, user_id: currentUserId }]);
    if (!error) {
      setUserPrayedIds([...userPrayedIds, requestId]);
      fetchRequests();
      Toast.show({ type: "success", text1: `Dua ettiniz, Allah kabul etsin.` });
    }
  };

  // --- MODAL AÇMA FONKSİYONLARI ---

  const handleDeletePress = (id) => {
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
          Toast.show({ type: "success", text1: `Dua isteği silindi.` });
        }
        setModalVisible(false);
      },
    });
    setModalVisible(true);
  };

  const showReportMenu = (item) => {
    const hasReported = userReportedIds.includes(item.id);
    if (hasReported) {
      Toast.show({ type: "warning", text1: `Bu duayı zaten şikayet ettiniz.` });
    } else {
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
            Toast.show({ type: "success", text1: `Şikayetiniz alındı.` });
          }
          setModalVisible(false);
        },
      });
      setModalVisible(true);
    }
  };

  const renderItem = ({ item }) => {
    const isOwner = item.user_id === currentUserId;
    const hasPrayed = userPrayedIds.includes(item.id);
    const date = new Date(item.created_at).toLocaleDateString("tr-TR", {
      hour: "2-digit",
      minute: "2-digit",
    });

    return (
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.ui.level2,
            borderLeftWidth: 1,
            borderLeftColor: isOwner ? theme.success : theme.accent,
          },
        ]}
      >
        <View style={styles.cardHeader}>
          <View>
            <Text
              allowFontScaling={false}
              style={[
                styles.userName,
                { color: isOwner ? theme.success : theme.accent },
              ]}
            >
              {isOwner ? "Senin İsteğin" : "Bir Kardeşin"}
            </Text>
            <Text
              allowFontScaling={false}
              style={[styles.categoryBadgeText, { color: theme.text.level3 }]}
            >
              {item.category || "Genel"}
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Text
              allowFontScaling={false}
              style={[styles.timeText, { color: theme.text.level4 }]}
            >
              {date}
            </Text>
            {!isOwner && (
              <TouchableOpacity
                onPress={() => showReportMenu(item)}
                style={{ padding: 4 }}
              >
                <Entypo
                  name="dots-three-vertical"
                  size={16}
                  color={theme.text.level4}
                />
              </TouchableOpacity>
            )}
          </View>
        </View>

        <Text
          allowFontScaling={false}
          style={[styles.cardText, { color: theme.text.level1 }]}
        >
          {item.content}
        </Text>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View
            style={[
              styles.progressContainer,
              { backgroundColor: theme.ui.level1 },
            ]}
          >
            <View
              style={[
                styles.progressBar,
                { width: `${(item.prayer_count / item.target_count) * 100}%` },
                isOwner
                  ? { backgroundColor: theme.success }
                  : { backgroundColor: theme.accent },
              ]}
            />
            <Text
              allowFontScaling={false}
              style={[styles.progressText, { color: theme.text.level3 }]}
            >
              {item.prayer_count} / {item.target_count} Dua
            </Text>
          </View>

          <View style={styles.actionRow}>
            {isOwner ? (
              <View style={styles.ownerActions}>
                <TouchableOpacity
                  style={[styles.editBtn, { backgroundColor: theme.success }]}
                  onPress={() => handleEditPress(item)}
                >
                  <Ionicons name="pencil" size={18} color="#FFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.deleteBtn, { backgroundColor: theme.error }]}
                  onPress={() => handleDeletePress(item.id)}
                >
                  <Ionicons name="trash" size={18} color="#FFF" />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[
                  styles.prayBtn,
                  { backgroundColor: theme.success },
                  hasPrayed && { backgroundColor: theme.ui.level3 },
                ]}
                onPress={() => !hasPrayed && handlePray(item.id)}
                disabled={hasPrayed}
              >
                <FontAwesome5
                  name={hasPrayed ? "check" : "praying-hands"}
                  size={14}
                  color="#FFF"
                />
                <Text allowFontScaling={false} style={styles.prayBtnText}>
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
      style={[styles.container, { backgroundColor: theme.ui.level1 }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <RamadanPattern opacity={0.1} />

      <View style={styles.header}>
        <Text
          allowFontScaling={false}
          style={[styles.headerTitle, { color: theme.text.level1 }]}
        >
          Dua Topluluğu
        </Text>
        <Text
          allowFontScaling={false}
          style={[styles.headerSubtitle, { color: theme.text.level3 }]}
        >
          "Bir Müslümanın, din kardeşine gıyabında yaptığı dua kabul olunur. O
          dua ettikçe melek: 'Âmin, aynısı sana da verilsin' der." (Müslim,
          Zikir, 87)
        </Text>
      </View>

      <View
        style={[
          styles.inputCard,
          { backgroundColor: theme.ui.level2 },
          !writeFocus && { flexDirection: "row", alignItems: "center" },
        ]}
      >
        {writeFocus && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginBottom: 12, flexGrow: 0 }}
            contentContainerStyle={{ alignItems: "center" }}
          >
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.categoryOption,
                  { backgroundColor: theme.ui.level1 },
                  selectedCategory === cat && {
                    backgroundColor: theme.success,
                  },
                ]}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.categoryOptionText,
                    { color: theme.text.level4 },
                    selectedCategory === cat && { color: "#FFF" },
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        <TextInput
          allowFontScaling={false}
          style={[
            styles.input,
            { color: theme.text.level1 },
            writeFocus && {
              backgroundColor: theme.ui.level3,
              width: "100%",
              borderRadius: 12,
              paddingHorizontal: 10,
              marginBottom: 10,
            },
          ]}
          placeholder={editingId ? "Duanı düzenle..." : "Dua isteği..."}
          placeholderTextColor={theme.text.level4}
          value={content}
          onChangeText={setContent}
          onFocus={() => setWriteFocus(true)}
          multiline
        />

        <View
          style={[
            styles.targetRow,
            !writeFocus && { flex: 1, justifyContent: "flex-end" },
          ]}
        >
          {writeFocus && (
            <View
              style={{
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                marginRight: 40,
              }}
            >
              <Text
                allowFontScaling={false}
                style={{ color: theme.text.level3, width: 75 }}
              >
                Hedef:{" "}
                <Text
                  allowFontScaling={false}
                  style={{ color: theme.text.level1, fontWeight: "bold" }}
                >
                  {targetCount}
                </Text>
              </Text>

              <Slider
                style={{ flex: 1, height: 40 }}
                minimumValue={0}
                maximumValue={TARGET_VALUES.length - 1}
                step={1}
                value={
                  TARGET_VALUES.indexOf(targetCount) !== -1
                    ? TARGET_VALUES.indexOf(targetCount)
                    : 1
                }
                onValueChange={(index) => setTargetCount(TARGET_VALUES[index])}
                minimumTrackTintColor={theme.accent}
                maximumTrackTintColor={theme.ui.level3}
                thumbTintColor={theme.accent}
              />
            </View>
          )}
          <View style={styles.actionButtonsContainer}>
            {writeFocus && (
              <TouchableOpacity
                style={[
                  styles.cancelBtn,
                  { backgroundColor: theme.error },
                  !editingId && { backgroundColor: theme.ui.level4 },
                ]}
                onPress={editingId ? handleCancel : handleMinimize}
              >
                <Ionicons
                  name={editingId ? "close" : "chevron-up"}
                  size={20}
                  color="#FFF"
                />
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.sendBtn,
                { backgroundColor: theme.accent },
                editingId && { backgroundColor: theme.success },
              ]}
              onPress={handleSubmit}
            >
              <Ionicons
                name={editingId ? "checkmark" : "send"}
                size={20}
                color="#FFF"
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={{ marginBottom: 15 }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {["Tümü", ...CATEGORIES].map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.filterChip,
                {
                  backgroundColor: theme.ui.level2,
                  borderColor: theme.ui.level3,
                },
                filterCategory === cat && {
                  backgroundColor: theme.accent,
                  borderColor: theme.accent,
                },
              ]}
              onPress={() => setFilterCategory(cat)}
            >
              <Text
                allowFontScaling={false}
                style={[
                  styles.filterChipText,
                  { color: theme.text.level3 },
                  filterCategory === cat && { color: "#FFF" },
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={requests}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 180 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />

      {/* --- ÖZEL MODAL BİLEŞENİ --- */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[styles.modalContent, { backgroundColor: theme.ui.level2 }]}
          >
            <View
              style={[
                styles.modalIconContainer,
                { backgroundColor: theme.ui.level1 },
              ]}
            >
              <Ionicons
                name={modalConfig.type === "delete" ? "trash" : "warning"}
                size={32}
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
              style={[styles.modalMessage, { color: theme.text.level3 }]}
            >
              {modalConfig.message}
            </Text>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[
                  styles.modalCancelBtn,
                  { backgroundColor: theme.ui.level3 },
                ]}
                onPress={() => setModalVisible(false)}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.modalCancelText, { color: theme.text.level1 }]}
                >
                  İptal
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalConfirmBtn,
                  {
                    backgroundColor:
                      modalConfig.type === "delete"
                        ? theme.error
                        : theme.warning,
                  },
                ]}
                onPress={modalConfig.onConfirm}
              >
                <Text allowFontScaling={false} style={styles.modalConfirmText}>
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
  container: { flex: 1, paddingHorizontal: 16 },
  header: { marginTop: 60, marginBottom: 15 },
  headerTitle: { fontSize: 24, fontWeight: "bold" },
  headerSubtitle: {
    fontSize: 13,
    marginTop: 8,
    fontStyle: "italic",
    lineHeight: 18,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterChipText: { fontSize: 13, fontWeight: "600" },
  inputCard: {
    borderRadius: 30,
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 20,
  },
  input: {
    width: "90%",
    minHeight: 40,
    fontSize: 16,
    textAlignVertical: "top",
  },
  categoryOption: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginRight: 8,
  },
  categoryOptionText: { fontSize: 12 },
  targetRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  actionButtonsContainer: { flexDirection: "row", marginLeft: "auto", gap: 8 },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  userName: { fontWeight: "bold", fontSize: 14 },
  categoryBadgeText: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: "600",
  },
  timeText: { fontSize: 11 },
  cardText: {
    fontSize: 16,
    marginBottom: 12,
    lineHeight: 22,
  },
  progressContainer: {
    width: "65%",
    height: 22,
    borderRadius: 11,
    overflow: "hidden",
    justifyContent: "center",
  },
  progressBar: { position: "absolute", height: "100%", opacity: 0.5 },
  progressText: {
    textAlign: "center",
    fontSize: 11,
    fontWeight: "bold",
  },
  actionRow: { flexDirection: "row" },
  prayBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    gap: 6,
  },
  prayedBtn: { backgroundColor: "#334155" },
  prayBtnText: { color: "#FFF", fontWeight: "bold", fontSize: 12 },
  ownerActions: { flexDirection: "row", gap: 8 },
  deleteBtn: {
    padding: 6,
    borderRadius: 10,
    justifyContent: "center",
  },
  editBtn: {
    padding: 6,
    borderRadius: 10,
    justifyContent: "center",
  },

  // MODAL STİLLERİ
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "80%",
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    elevation: 5,
  },
  modalIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 10,
  },
  modalMessage: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 20,
    lineHeight: 20,
  },
  modalButtons: {
    flexDirection: "row",
    width: "100%",
    justifyContent: "space-between",
    gap: 10,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  modalCancelText: { fontWeight: "bold", fontSize: 15 },
  modalConfirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  modalConfirmText: { color: "#FFF", fontWeight: "bold", fontSize: 15 },
});
