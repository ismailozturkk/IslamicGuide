import RamadanPattern from "@/components/RamadanPattern";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSettings } from "@/context/SettingsContext";
import { useHaptics } from "@/hooks/useHaptics";
import { readStoredSession, supabase } from "@/database/supabase";
import { useTheme } from "@/hooks/useTheme";
import {
  getCachedPrayerRequests,
  getPrayerRequests,
  getPrayerRequestCooldown,
  invalidatePrayerRequestCache,
  PRAYER_REQUEST_COOLDOWN_MS,
  PrayerRequest,
  updateCachedPrayerRequests,
} from "@/services/communityPrayerService";
import { Entypo, FontAwesome5, Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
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
const BLOCKED_USERS_KEY = "@blocked_users";
const formatCooldown = (ms: number) => {
  const totalMinutes = Math.ceil(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours <= 0) return `${minutes} dk`;
  if (minutes === 0) return `${hours} sa`;
  return `${hours} sa ${minutes} dk`;
};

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

const PrayerRequestLoadingSkeleton = ({ theme }: { theme: ReturnType<typeof useTheme> }) => {
  const pulse = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 760,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.35,
          duration: 760,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={styles.loadingList}>
      {[0, 1, 2].map((item) => (
        <Animated.View
          key={item}
          style={[
            styles.loadingCard,
            {
              opacity: pulse,
              backgroundColor: theme.ui.level2,
              borderColor: theme.ui.level3,
            },
          ]}
        >
          <View style={[styles.loadingAccent, { backgroundColor: theme.accent }]} />
          <View style={styles.loadingBody}>
            <View style={styles.loadingTopRow}>
              <View style={[styles.loadingPill, { backgroundColor: theme.ui.level3 }]} />
              <View style={[styles.loadingTime, { backgroundColor: theme.ui.level3 }]} />
            </View>
            <View style={[styles.loadingLine, { backgroundColor: theme.ui.level3 }]} />
            <View
              style={[
                styles.loadingLine,
                styles.loadingLineShort,
                { backgroundColor: theme.ui.level3 },
              ]}
            />
            <View style={[styles.loadingProgress, { backgroundColor: theme.ui.level3 }]} />
          </View>
        </Animated.View>
      ))}
    </View>
  );
};

// ─── ComunityScreen ──────────────────────────────────────
const ComunityScreen = () => {
  const { settingsState } = useSettings();
  const { triggerHaptic } = useHaptics();
  const appLanguage = settingsState.language;
  const theme = useTheme();

  const initialCachedRequests = getCachedPrayerRequests(appLanguage);
  const [allRequests, setAllRequests] = useState<PrayerRequest[]>(
    initialCachedRequests ?? [],
  );
  const [requestsLoaded, setRequestsLoaded] = useState(
    Boolean(initialCachedRequests),
  );
  const [loadingRequests, setLoadingRequests] = useState(
    !initialCachedRequests,
  );
  const [content, setContent] = useState("");
  const [targetCount, setTargetCount] = useState(10);
  const [selectedCategory, setSelectedCategory] = useState("Genel");
  const [filterCategory, setFilterCategory] = useState("Tümü");

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [userPrayedIds, setUserPrayedIds] = useState<string[]>([]);
  const [userReportedIds, setUserReportedIds] = useState<string[]>([]);
  const [blockedUserIds, setBlockedUserIds] = useState<string[]>([]);
  const [menuItem, setMenuItem] = useState<PrayerRequest | null>(null);
  const [pendingPrayerIds, setPendingPrayerIds] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [inputFocused, setInputFocused] = useState(false);
  const [lastRequestCreatedAt, setLastRequestCreatedAt] = useState<string | null>(null);
  const [cooldownNow, setCooldownNow] = useState(() => Date.now());
  const [submittingRequest, setSubmittingRequest] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [modalConfig, setModalConfig] = useState({
    title: "",
    message: "",
    type: "",
    onConfirm: () => {},
  });

  const inputRef = useRef<TextInput>(null);
  const insets = useSafeAreaInsets();
  const [inputHeight, setInputHeight] = useState(36);
  const MAX_INPUT_HEIGHT = 240;
  const remaining = 600 - content.length;
  const cooldownRemainingMs = lastRequestCreatedAt
    ? Math.max(
        0,
        PRAYER_REQUEST_COOLDOWN_MS -
          (cooldownNow - new Date(lastRequestCreatedAt).getTime()),
      )
    : 0;
  const isCreateCooldownActive = !editingId && cooldownRemainingMs > 0;

  // Client-side filtre — kategori + engellenen kullanıcılar (ağ isteği yok)
  const requests = useMemo(() => {
    const visible = allRequests.filter(
      (r) => !blockedUserIds.includes(r.user_id),
    );
    if (filterCategory === "Tümü") return visible;
    return visible.filter((r) => r.category === filterCategory);
  }, [allRequests, filterCategory, blockedUserIds]);

  // Klavye kapanınca genişletilmiş paneli kapat
  useEffect(() => {
    const sub = Keyboard.addListener("keyboardDidHide", () => {
      setInputFocused(false);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => setCooldownNow(Date.now()), 60000);
    return () => clearInterval(interval);
  }, []);

  // Engellenen kullanıcıları yerel depodan yükle.
  useEffect(() => {
    AsyncStorage.getItem(BLOCKED_USERS_KEY)
      .then((raw) => {
        if (raw) setBlockedUserIds(JSON.parse(raw));
      })
      .catch(() => {});
  }, []);

  const blockUser = useCallback(
    (userId: string) => {
      setBlockedUserIds((prev) => {
        if (prev.includes(userId)) return prev;
        const next = [...prev, userId];
        AsyncStorage.setItem(BLOCKED_USERS_KEY, JSON.stringify(next)).catch(
          () => {},
        );
        return next;
      });
    },
    [],
  );

  const fetchUserPrayedList = useCallback(async (userId: string) => {
    const { data } = await supabase
      .from("prayers_given")
      .select("request_id")
      .eq("user_id", userId);
    setUserPrayedIds(data?.map((p: any) => p.request_id) || []);
  }, []);

  const fetchUserReportedList = useCallback(async (userId: string) => {
    const { data } = await supabase
      .from("reports_given")
      .select("request_id")
      .eq("user_id", userId);
    setUserReportedIds(data?.map((p: any) => p.request_id) || []);
  }, []);

  const getUser = useCallback(async () => {
    const userId = (await readStoredSession())?.user?.id ?? null;
    setCurrentUserId(userId);
    if (userId) {
      fetchUserPrayedList(userId);
      fetchUserReportedList(userId);
      const cooldown = await getPrayerRequestCooldown(userId, appLanguage);
      setLastRequestCreatedAt(cooldown.lastCreatedAt);
    }
  }, [appLanguage, fetchUserPrayedList, fetchUserReportedList]);

  const fetchRequests = useCallback(async () => {
    const cached = getCachedPrayerRequests(appLanguage);
    if (cached) {
      setAllRequests(cached);
      setRequestsLoaded(true);
      setLoadingRequests(false);
    } else {
      setAllRequests([]);
      setRequestsLoaded(false);
      setLoadingRequests(true);
    }

    try {
      const data = await getPrayerRequests(appLanguage);
      setAllRequests(data);
      setRequestsLoaded(true);
    } catch {
      setRequestsLoaded(true);
      Toast.show({ type: "error", text1: "Dua istekleri yüklenemedi.", text2: "İnternet bağlantınızı kontrol edin." });
    } finally {
      setLoadingRequests(false);
    }
  }, [appLanguage]);

  const syncRequestCache = useCallback((updater: (items: PrayerRequest[]) => PrayerRequest[]) => {
    setAllRequests((prev) =>
      updater(prev).filter((item) => item.prayer_count < item.target_count),
    );
    updateCachedPrayerRequests(appLanguage, updater);
    const cached = getCachedPrayerRequests(appLanguage);
    if (cached) {
      setAllRequests(cached);
    }
  }, [appLanguage]);

  useEffect(() => {
    getUser();
  }, [getUser]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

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
    if (submittingRequest) return;
    if (!editingId && !currentUserId) {
      Toast.show({ type: "warning", text1: "Dua isteği için giriş yapmalısınız." });
      return;
    }
    if (isCreateCooldownActive) {
      Toast.show({
        type: "warning",
        text1: `Yeni dua isteği için ${formatCooldown(cooldownRemainingMs)} bekleyin.`,
      });
      return;
    }
    triggerHaptic();
    setSubmittingRequest(true);
    if (editingId) {
      const { data, error } = await supabase
        .from("prayer_requests")
        .update({
          content,
          target_count: targetCount,
          category: selectedCategory,
        })
        .eq("id", editingId)
        .select("*")
        .single();
      if (!error && data) {
        syncRequestCache((items) =>
          items.map((item) =>
            item.id === editingId ? (data as PrayerRequest) : item,
          ),
        );
        handleCancel();
        Toast.show({ type: "success", text1: "Dua isteği güncellendi." });
      } else {
        Toast.show({ type: "error", text1: "Dua isteği güncellenemedi.", text2: "Lütfen tekrar deneyin." });
      }
    } else {
      const { data, error } = await supabase
        .from("prayer_requests")
        .insert([
          {
            content,
            user_id: currentUserId,
            target_count: targetCount,
            category: selectedCategory,
            language: appLanguage,
          },
        ])
        .select("*")
        .single();
      if (!error && data) {
        syncRequestCache((items) => [data as PrayerRequest, ...items]);
        setLastRequestCreatedAt((data as PrayerRequest).created_at);
        setCooldownNow(Date.now());
        handleCancel();
        Toast.show({ type: "success", text1: "Dua isteği paylaşıldı." });
      } else {
        Toast.show({ type: "error", text1: "Dua isteği paylaşılamadı.", text2: "Lütfen tekrar deneyin." });
      }
    }
    setSubmittingRequest(false);
  };

  const handleEditPress = (item: PrayerRequest) => {
    triggerHaptic();
    setContent(item.content);
    setTargetCount(item.target_count);
    setSelectedCategory(item.category || "Genel");
    setEditingId(item.id);
    setInputFocused(true);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handlePray = async (requestId: string) => {
    if (!currentUserId) {
      Toast.show({ type: "warning", text1: "Dua etmek için giriş yapmalısınız." });
      return;
    }
    if (userPrayedIds.includes(requestId) || pendingPrayerIds.includes(requestId)) {
      return;
    }

    triggerHaptic();
    setPendingPrayerIds((prev) => [...prev, requestId]);
    const { error } = await supabase
      .from("prayers_given")
      .insert([{ request_id: requestId, user_id: currentUserId }]);
    if (!error) {
      setUserPrayedIds((prev) => [...prev, requestId]);
      syncRequestCache((items) =>
        items.map((item) =>
          item.id === requestId
            ? { ...item, prayer_count: item.prayer_count + 1 }
            : item,
        ),
      );
      Toast.show({ type: "success", text1: "Dua ettiniz, Allah kabul etsin." });
    } else {
      Toast.show({ type: "error", text1: "Kaydedilemedi, bağlantınızı kontrol edin.", text2: "Lütfen tekrar deneyin." });
    }
    setPendingPrayerIds((prev) => prev.filter((id) => id !== requestId));
  };

  const handleDeletePress = (id: string) => {
    triggerHaptic();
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
          syncRequestCache((items) => items.filter((item) => item.id !== id));
          Toast.show({ type: "success", text1: "Dua isteği silindi." });
        } else {
          Toast.show({ type: "error", text1: "Dua isteği silinemedi.", text2: "Lütfen tekrar deneyin." });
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
    triggerHaptic();
    setModalConfig({
      title: "Şikayet Et",
      message: "Bu içeriği uygunsuz olduğu için şikayet etmek istiyor musun?",
      type: "report",
      onConfirm: async () => {
        const { error } = await supabase
          .from("reports_given")
          .insert([{ request_id: item.id, user_id: currentUserId }]);
        if (!error) {
          setUserReportedIds((prev) => [...prev, item.id]);
          invalidatePrayerRequestCache(appLanguage);
          Toast.show({ type: "success", text1: "Şikayetiniz alındı." });
        } else {
          Toast.show({ type: "error", text1: "Şikayet gönderilemedi.", text2: "Lütfen tekrar deneyin." });
        }
        setModalVisible(false);
      },
    });
    setModalVisible(true);
  };

  const openItemMenu = (item: PrayerRequest) => {
    triggerHaptic();
    setMenuItem(item);
  };

  const handleReportFromMenu = (item: PrayerRequest) => {
    setMenuItem(null);
    showReportMenu(item);
  };

  const handleBlockFromMenu = (item: PrayerRequest) => {
    setMenuItem(null);
    triggerHaptic();
    setModalConfig({
      title: "Kullanıcıyı Engelle",
      message:
        "Bu kullanıcının tüm dua isteklerini artık görmeyeceksin. Devam etmek istiyor musun?",
      type: "block",
      onConfirm: () => {
        blockUser(item.user_id);
        Toast.show({ type: "success", text1: "Kullanıcı engellendi." });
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
    const isPraying = pendingPrayerIds.includes(item.id);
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
                  onPress={() => openItemMenu(item)}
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
                  hasPrayed || isPraying
                    ? {
                        backgroundColor: theme.ui.level3,
                        borderColor: theme.ui.level4,
                      }
                    : { backgroundColor: accentColor },
                ]}
                onPress={() => !hasPrayed && handlePray(item.id)}
                disabled={hasPrayed || isPraying}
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
                  {hasPrayed ? "Dua Edildi" : isPraying ? "İşleniyor" : "Dua Et"}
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
              {loadingRequests && !requestsLoaded
                ? "Dualar yükleniyor..."
                : requests.length > 0
                  ? `${requests.length} aktif dua isteği`
                  : filterCategory === "Tümü"
                    ? "Henüz dua isteği yok"
                    : "Bu kategoride dua isteği yok"}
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
            loadingRequests && !requestsLoaded ? (
              <PrayerRequestLoadingSkeleton theme={theme} />
            ) : (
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
                  {filterCategory === "Tümü"
                    ? "Henüz dua isteği yok"
                    : "Bu kategoride dua isteği yok"}
                </Text>
              </View>
            )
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
            style={[
              styles.textInput,
              {
                color: theme.text.level1,
                height: Math.max(36, Math.min(inputHeight, MAX_INPUT_HEIGHT)),
              },
            ]}
            placeholder={editingId ? "Duanı düzenle..." : "Dua isteğini yaz..."}
            placeholderTextColor={theme.text.level5}
            value={content}
            onChangeText={setContent}
            onFocus={() => setInputFocused(true)}
            onContentSizeChange={(e) =>
              setInputHeight(e.nativeEvent.contentSize.height + 4)
            }
            multiline
            maxLength={600}
          />
          <View
            style={{
              alignItems: "flex-end",
              gap: 6,
              justifyContent: "flex-end",
            }}
          >
            {content.length > 0 && (
              <Text
                allowFontScaling={false}
                style={{
                  fontSize: 10,
                  fontWeight: "700",
                  color:
                    remaining < 50
                      ? theme.error
                      : remaining < 150
                        ? theme.warning
                        : theme.text.level5,
                }}
              >
                {remaining}
              </Text>
            )}
            {isCreateCooldownActive && (
              <Text
                allowFontScaling={false}
                style={{
                  fontSize: 10,
                  fontWeight: "800",
                  color: theme.warning,
                }}
              >
                {formatCooldown(cooldownRemainingMs)}
              </Text>
            )}
            <View
              style={{ flexDirection: "row", gap: 6, alignItems: "center" }}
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
                      ? isCreateCooldownActive || submittingRequest
                        ? theme.ui.level4
                        : theme.accent
                      : theme.ui.level4,
                    ...(editingId ? { backgroundColor: theme.success } : {}),
                  },
                ]}
                disabled={
                  submittingRequest ||
                  (Boolean(content.trim()) && isCreateCooldownActive)
                }
                activeOpacity={0.8}
              >
                <Ionicons
                  name={
                    editingId ? "checkmark" : content.trim() ? "send" : "add"
                  }
                  size={18}
                  color="#fff"
                />
              </TouchableOpacity>
            </View>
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
                  {modalConfig.type === "delete"
                    ? "Sil"
                    : modalConfig.type === "block"
                      ? "Engelle"
                      : "Şikayet Et"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── İçerik Aksiyon Menüsü (şikayet / engelle) ── */}
      <Modal
        animationType="fade"
        transparent
        visible={menuItem !== null}
        onRequestClose={() => setMenuItem(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setMenuItem(null)}
        >
          <View
            style={[
              styles.menuSheet,
              { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 },
            ]}
          >
            <TouchableOpacity
              style={[styles.menuRow, { borderBottomWidth: 1, borderBottomColor: theme.ui.level3 }]}
              onPress={() => menuItem && handleReportFromMenu(menuItem)}
            >
              <Ionicons name="flag-outline" size={20} color={theme.warning} />
              <Text
                allowFontScaling={false}
                style={[styles.menuRowText, { color: theme.text.level1 }]}
              >
                Şikayet Et
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => menuItem && handleBlockFromMenu(menuItem)}
            >
              <Ionicons name="person-remove-outline" size={20} color={theme.error} />
              <Text
                allowFontScaling={false}
                style={[styles.menuRowText, { color: theme.error }]}
              >
                Kullanıcıyı Engelle
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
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
  loadingList: {
    gap: 10,
    paddingTop: 8,
  },
  loadingCard: {
    minHeight: 118,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    overflow: "hidden",
  },
  loadingAccent: {
    width: 4,
  },
  loadingBody: {
    flex: 1,
    padding: 13,
    gap: 10,
  },
  loadingTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  loadingPill: {
    width: 110,
    height: 20,
    borderRadius: 10,
  },
  loadingTime: {
    width: 44,
    height: 14,
    borderRadius: 7,
  },
  loadingLine: {
    width: "92%",
    height: 14,
    borderRadius: 7,
  },
  loadingLineShort: {
    width: "64%",
  },
  loadingProgress: {
    width: "100%",
    height: 6,
    borderRadius: 3,
    marginTop: 4,
  },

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
    textAlignVertical: "top",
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
  menuSheet: {
    width: "78%",
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  menuRowText: { fontSize: 15, fontWeight: "600" },
  modalBtns: { flexDirection: "row", gap: 10, width: "100%", marginTop: 4 },
  modalBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
  },
  modalBtnText: { fontWeight: "700", fontSize: 15 },
});
