import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import { useSettings } from "@/context/SettingsContext";
import { supabase } from "@/database/supabase";
import { useHaptics } from "@/hooks/useHaptics";
import { useTheme } from "@/hooks/useTheme";
import {
  getUserPrayerRequests,
  PrayerRequest,
  PRAYER_REQUEST_EXPIRY_MS,
  updateCachedPrayerRequests,
} from "@/services/communityPrayerService";
import { FontAwesome5, Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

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

const formatRemainingDays = (createdAt: string) => {
  const expiresAt = new Date(createdAt).getTime() + PRAYER_REQUEST_EXPIRY_MS;
  const remainingDays = Math.max(
    0,
    Math.ceil((expiresAt - Date.now()) / (24 * 60 * 60 * 1000)),
  );
  return remainingDays <= 0 ? "Bugün silinir" : `${remainingDays} gün kaldı`;
};

const PrayerRequestsScreen = () => {
  const theme = useTheme();
  const { triggerHaptic } = useHaptics();
  const { settingsState } = useSettings();
  const appLanguage = settingsState.appLanguage || "tr";

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [requests, setRequests] = useState<PrayerRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editItem, setEditItem] = useState<PrayerRequest | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editCategory, setEditCategory] = useState("Genel");
  const [editTargetCount, setEditTargetCount] = useState(10);

  const totals = useMemo(() => {
    const completed = requests.filter(
      (item) => item.prayer_count >= item.target_count,
    ).length;
    return {
      active: requests.length - completed,
      completed,
      totalPrayers: requests.reduce((sum, item) => sum + item.prayer_count, 0),
    };
  }, [requests]);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.auth.getUser();
    const userId = data.user?.id ?? null;
    setCurrentUserId(userId);

    if (!userId) {
      setRequests([]);
      setLoading(false);
      return;
    }

    try {
      const data = await getUserPrayerRequests(userId, appLanguage);
      setRequests(data);
    } catch {
      Toast.show({ type: "error", text1: "Dua istekleri yüklenemedi." });
    } finally {
      setLoading(false);
    }
  }, [appLanguage]);

  useFocusEffect(
    useCallback(() => {
      loadRequests();
    }, [loadRequests]),
  );

  const openEdit = (item: PrayerRequest) => {
    triggerHaptic();
    setEditItem(item);
    setEditContent(item.content);
    setEditCategory(item.category || "Genel");
    setEditTargetCount(item.target_count);
  };

  const closeEdit = () => {
    setEditItem(null);
    setEditContent("");
    setEditCategory("Genel");
    setEditTargetCount(10);
  };

  const saveEdit = async () => {
    if (!editItem || !currentUserId || !editContent.trim() || saving) return;
    setSaving(true);

    const { data, error } = await supabase
      .from("prayer_requests")
      .update({
        content: editContent.trim(),
        category: editCategory,
        target_count: editTargetCount,
      })
      .eq("id", editItem.id)
      .eq("user_id", currentUserId)
      .select("*")
      .single();

    setSaving(false);

    if (error || !data) {
      Toast.show({ type: "error", text1: "Dua isteği güncellenemedi." });
      return;
    }

    const updated = data as PrayerRequest;
    setRequests((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item)),
    );
    updateCachedPrayerRequests(appLanguage, (items) =>
      items.map((item) => (item.id === updated.id ? updated : item)),
    );
    closeEdit();
    Toast.show({ type: "success", text1: "Dua isteği güncellendi." });
  };

  const deleteRequest = (item: PrayerRequest) => {
    if (!currentUserId) return;
    triggerHaptic();

    Alert.alert(
      "Dua isteğini sil",
      "Bu dua isteğini kalıcı olarak silmek istiyor musun?",
      [
        { text: "Vazgeç", style: "cancel" },
        {
          text: "Sil",
          style: "destructive",
          onPress: async () => {
            const { error } = await supabase
              .from("prayer_requests")
              .delete()
              .eq("id", item.id)
              .eq("user_id", currentUserId);

            if (error) {
              Toast.show({ type: "error", text1: "Dua isteği silinemedi." });
              return;
            }

            setRequests((prev) => prev.filter((request) => request.id !== item.id));
            updateCachedPrayerRequests(appLanguage, (items) =>
              items.filter((request) => request.id !== item.id),
            );
            Toast.show({ type: "success", text1: "Dua isteği silindi." });
          },
        },
      ],
    );
  };

  const renderRequest = ({ item }: { item: PrayerRequest }) => {
    const accentColor = CATEGORY_COLORS[item.category] || CATEGORY_COLORS.Genel;
    const progress = Math.min(item.prayer_count / item.target_count, 1);
    const completed = item.prayer_count >= item.target_count;

    return (
      <View
        style={[
          styles.card,
          { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 },
        ]}
      >
        <View style={[styles.cardAccent, { backgroundColor: accentColor }]} />
        <View style={styles.cardBody}>
          <View style={styles.cardTopRow}>
            <View
              style={[styles.categoryPill, { backgroundColor: `${accentColor}20` }]}
            >
              <View style={[styles.categoryDot, { backgroundColor: accentColor }]} />
              <Text style={[styles.categoryText, { color: accentColor }]}>
                {item.category || "Genel"}
              </Text>
            </View>
            <Text style={[styles.expiryText, { color: theme.text.level5 }]}>
              {formatRemainingDays(item.created_at)}
            </Text>
          </View>

          <Text style={[styles.contentText, { color: theme.text.level1 }]}>
            {item.content}
          </Text>

          <View style={styles.progressRow}>
            <View
              style={[styles.progressTrack, { backgroundColor: theme.ui.level3 }]}
            >
              <View
                style={[
                  styles.progressFill,
                  { width: `${progress * 100}%`, backgroundColor: accentColor },
                ]}
              />
            </View>
            <Text style={[styles.progressText, { color: theme.text.level4 }]}>
              {item.prayer_count} / {item.target_count}
            </Text>
          </View>

          <View style={styles.bottomRow}>
            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor: completed
                    ? `${theme.success}18`
                    : `${theme.warning}18`,
                },
              ]}
            >
              <FontAwesome5
                name={completed ? "check" : "praying-hands"}
                size={12}
                color={completed ? theme.success : theme.warning}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: completed ? theme.success : theme.warning },
                ]}
              >
                {completed ? "Tamamlandı" : "Yayında"}
              </Text>
            </View>
            <View style={styles.actions}>
              <TouchableOpacity
                onPress={() => openEdit(item)}
                style={[
                  styles.actionButton,
                  {
                    backgroundColor: `${theme.success}18`,
                    borderColor: `${theme.success}40`,
                  },
                ]}
              >
                <Ionicons name="pencil" size={14} color={theme.success} />
                <Text style={[styles.actionText, { color: theme.success }]}>
                  Düzenle
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => deleteRequest(item)}
                style={[
                  styles.actionButton,
                  {
                    backgroundColor: `${theme.error}18`,
                    borderColor: `${theme.error}40`,
                  },
                ]}
              >
                <Ionicons name="trash" size={14} color={theme.error} />
                <Text style={[styles.actionText, { color: theme.error }]}>Sil</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      <RamadanPattern opacity={0.03} />
      <View style={styles.header}>
        <TouchableOpacity onPress={router.back} style={styles.backButton}>
          <IconSymbol
            family="MaterialCommunityIcons"
            name="keyboard-backspace"
            size={24}
            color={theme.text.level3}
          />
        </TouchableOpacity>
        <View>
          <Text style={[styles.title, { color: theme.text.level1 }]}>
            Dua İsteklerim
          </Text>
          <Text style={[styles.subtitle, { color: theme.text.level5 }]}>
            Yayınladığın istekleri buradan yönet
          </Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        {[
          { label: "Yayında", value: totals.active, color: theme.warning },
          { label: "Tamamlanan", value: totals.completed, color: theme.success },
          { label: "Dua", value: totals.totalPrayers, color: theme.accent },
        ].map((item) => (
          <View
            key={item.label}
            style={[
              styles.statCard,
              { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 },
            ]}
          >
            <Text style={[styles.statValue, { color: item.color }]}>
              {item.value}
            </Text>
            <Text style={[styles.statLabel, { color: theme.text.level5 }]}>
              {item.label}
            </Text>
          </View>
        ))}
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator color={theme.accent} />
          <Text style={[styles.centerText, { color: theme.text.level5 }]}>
            Dua istekleri yükleniyor...
          </Text>
        </View>
      ) : (
        <FlatList
          data={requests}
          keyExtractor={(item) => item.id}
          renderItem={renderRequest}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.centerState}>
              <FontAwesome5
                name="praying-hands"
                size={34}
                color={theme.ui.level4}
              />
              <Text style={[styles.centerText, { color: theme.text.level5 }]}>
                Henüz yayınladığın dua isteği yok.
              </Text>
            </View>
          }
        />
      )}

      <Modal visible={!!editItem} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            style={styles.modalAvoidingView}
          >
            <View
              style={[
                styles.modalSheet,
                { backgroundColor: theme.ui.level1, borderColor: theme.ui.level3 },
              ]}
            >
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text.level1 }]}>
                  Dua İsteğini Düzenle
                </Text>
                <TouchableOpacity onPress={closeEdit} style={styles.iconButton}>
                  <Ionicons name="close" size={20} color={theme.text.level4} />
                </TouchableOpacity>
              </View>

              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                <TextInput
                  value={editContent}
                  onChangeText={setEditContent}
                  multiline
                  maxLength={500}
                  placeholder="Dua isteğini yaz..."
                  placeholderTextColor={theme.text.level5}
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.ui.level2,
                      borderColor: theme.ui.level3,
                      color: theme.text.level1,
                    },
                  ]}
                />

                <Text style={[styles.fieldLabel, { color: theme.text.level4 }]}>
                  Kategori
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.categoryRow}>
                    {CATEGORIES.map((category) => {
                      const selected = category === editCategory;
                      const color =
                        CATEGORY_COLORS[category] || CATEGORY_COLORS.Genel;
                      return (
                        <TouchableOpacity
                          key={category}
                          onPress={() => setEditCategory(category)}
                          style={[
                            styles.categoryOption,
                            {
                              backgroundColor: selected
                                ? `${color}22`
                                : theme.ui.level2,
                              borderColor: selected ? color : theme.ui.level3,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.categoryOptionText,
                              { color: selected ? color : theme.text.level4 },
                            ]}
                          >
                            {category}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>

                <View style={styles.targetHeader}>
                  <Text style={[styles.fieldLabel, { color: theme.text.level4 }]}>
                    Hedef dua sayısı
                  </Text>
                  <Text style={[styles.targetValue, { color: theme.accent }]}>
                    {editTargetCount}
                  </Text>
                </View>
                <Slider
                  minimumValue={0}
                  maximumValue={TARGET_VALUES.length - 1}
                  step={1}
                  value={Math.max(0, TARGET_VALUES.indexOf(editTargetCount))}
                  onValueChange={(index) =>
                    setEditTargetCount(TARGET_VALUES[Math.round(index)])
                  }
                  minimumTrackTintColor={theme.accent}
                  maximumTrackTintColor={theme.ui.level4}
                  thumbTintColor={theme.accent}
                />

                <TouchableOpacity
                  onPress={saveEdit}
                  disabled={!editContent.trim() || saving}
                  style={[
                    styles.saveButton,
                    {
                      backgroundColor:
                        !editContent.trim() || saving
                          ? theme.ui.level4
                          : theme.accent,
                    },
                  ]}
                >
                  {saving ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.saveText}>Kaydet</Text>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 14,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 24, fontWeight: "800" },
  subtitle: { fontSize: 12, marginTop: 2 },
  statsRow: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: "center",
  },
  statValue: { fontSize: 20, fontWeight: "800" },
  statLabel: { fontSize: 11, marginTop: 2 },
  listContent: { paddingHorizontal: 20, paddingBottom: 28, gap: 12 },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
    flexDirection: "row",
  },
  cardAccent: { width: 5 },
  cardBody: { flex: 1, padding: 14 },
  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  categoryPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    maxWidth: "70%",
  },
  categoryDot: { width: 6, height: 6, borderRadius: 3 },
  categoryText: { fontSize: 11, fontWeight: "800" },
  expiryText: { fontSize: 11, fontWeight: "600" },
  contentText: { fontSize: 15, lineHeight: 22, marginTop: 12 },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 14,
  },
  progressTrack: {
    flex: 1,
    height: 7,
    borderRadius: 999,
    overflow: "hidden",
  },
  progressFill: { height: "100%", borderRadius: 999 },
  progressText: { fontSize: 12, fontWeight: "700" },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 14,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  statusText: { fontSize: 12, fontWeight: "800" },
  actions: { flexDirection: "row", gap: 8 },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  actionText: { fontSize: 12, fontWeight: "800" },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 28,
  },
  centerText: { fontSize: 13, textAlign: "center" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalAvoidingView: {
    width: "100%",
    justifyContent: "flex-end",
  },
  modalSheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    maxHeight: "88%",
    padding: 20,
    paddingBottom: 28,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  modalTitle: { fontSize: 18, fontWeight: "800" },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    minHeight: 120,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    textAlignVertical: "top",
    fontSize: 14,
    lineHeight: 21,
  },
  fieldLabel: { fontSize: 12, fontWeight: "800", marginTop: 16, marginBottom: 8 },
  categoryRow: { flexDirection: "row", gap: 8, paddingRight: 20 },
  categoryOption: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  categoryOptionText: { fontSize: 12, fontWeight: "700" },
  targetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
  },
  targetValue: { fontSize: 16, fontWeight: "800" },
  saveButton: {
    height: 48,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 18,
  },
  saveText: { color: "#fff", fontSize: 15, fontWeight: "800" },
});

export default PrayerRequestsScreen;
