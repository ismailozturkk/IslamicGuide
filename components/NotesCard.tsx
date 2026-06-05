/**
 * NotesCard — ProfilScreen içindeki "Notlarım" widget'ı
 *
 * Kullanım:
 *   import NotesCard from "@/components/NotesCard";
 *   <NotesCard theme={theme} />
 *
 * Bağımlılıklar:
 *   - AsyncStorage  (NotesScreen ile aynı STORAGE_KEY)
 *   - IconSymbol    (mevcut bileşen)
 *   - expo-router   (router.push)
 */

import IconSymbol from "@/components/IconSymbol";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "@/database/supabase";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

// ─── Types (NotesScreen ile aynı) ────────────────────────────────────────────

type NoteType = "note" | "todo";

interface TodoItem {
  id: string;
  text: string;
  done: boolean;
}

interface Note {
  id: string;
  type: NoteType;
  title: string;
  content: string;
  todos: TodoItem[];
  createdAt: number;
  updatedAt: number;
  color: string;
  dueDate?: string;
  reminderId?: string;
}

// ─── Sabitler ─────────────────────────────────────────────────────────────────

const BASE_STORAGE_KEY = "@islamic_guide_notes";

async function getUserId(): Promise<string> {
  try {
    const { data } = await supabase.auth.getUser();
    return data.user?.id || "anonymous";
  } catch {
    return "anonymous";
  }
}

async function loadNotes(): Promise<Note[]> {
  try {
    const userId = await getUserId();
    const key = `${BASE_STORAGE_KEY}_${userId}`;
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

// ─── NotesCard ────────────────────────────────────────────────────────────────

interface NotesCardProps {
  theme: any;
}

const NotesCard: React.FC<NotesCardProps> = ({ theme }) => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loaded, setLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadNotes().then((data) => {
        setNotes(data);
        setLoaded(true);
      });
    }, []),
  );

  // ── İstatistikler ─────────────────────────────────────────────────────────

  const noteItems = notes.filter((n) => n.type === "note");
  const todoLists = notes.filter((n) => n.type === "todo");

  // Tüm todo listelerinin toplam görev ve tamamlanma oranı
  const totalTodos = todoLists.reduce((acc, n) => acc + n.todos.length, 0);
  const doneTodos = todoLists.reduce(
    (acc, n) => acc + n.todos.filter((t) => t.done).length,
    0,
  );
  const pendingTodos = totalTodos - doneTodos;
  const progressPct =
    totalTodos > 0 ? Math.round((doneTodos / totalTodos) * 100) : 0;

  // Son güncellenen 3 öğe (note veya todo — karışık)
  const recentItems = [...notes]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 3);

  const isEmpty = notes.length === 0;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <View style={styles.wrapper}>
      <TouchableOpacity
        onPress={() => router.push("../screens/Profile/NotesScreen")}
        style={[
          styles.card,
          { backgroundColor: theme.ui.level2, borderColor: theme.ui.level4 },
        ]}
        activeOpacity={0.8}
      >
        {/* ── Başlık Satırı ── */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: theme.brand.gold + "22" },
              ]}
            >
              <IconSymbol
                family="Ionicons"
                name="journal"
                size={20}
                color={theme.brand.gold}
              />
            </View>
            <View>
              <Text
                allowFontScaling={false}
                style={[styles.title, { color: theme.accent }]}
              >
                Notlarım
              </Text>
              <Text
                allowFontScaling={false}
                style={[styles.subtitle, { color: theme.text.level4 }]}
              >
                Notlar ve yapılacaklar listesi
              </Text>
            </View>
          </View>

          <View style={styles.headerRight}>
            {/* Bekleyen görev badge'i */}
            {pendingTodos > 0 && (
              <View
                style={[
                  styles.pendingBadge,
                  { backgroundColor: theme.warning + "22" },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.pendingBadgeText, { color: theme.warning }]}
                >
                  {pendingTodos} bekliyor
                </Text>
              </View>
            )}
            <IconSymbol
              family="Ionicons"
              name="chevron-forward"
              size={18}
              color={theme.accent}
            />
          </View>
        </View>

        {/* ── İçerik ── */}
        {!loaded ? null : isEmpty ? (
          /* Boş state */
          <View style={[styles.emptyBox, { backgroundColor: theme.ui.level3 }]}>
            <IconSymbol
              family="Ionicons"
              name="pencil-outline"
              size={22}
              color={theme.text.level5}
            />
            <Text
              allowFontScaling={false}
              style={[styles.emptyText, { color: theme.text.level4 }]}
            >
              Henüz not eklenmemiş
            </Text>
          </View>
        ) : (
          <>
            {/* ── Stat Çubukları ── */}
            <View
              style={[styles.statRow, { backgroundColor: theme.ui.level3 }]}
            >
              {/* Not sayısı */}
              <View style={styles.statItem}>
                <IconSymbol
                  family="Ionicons"
                  name="document-text"
                  size={14}
                  color={theme.accent}
                />
                <Text
                  allowFontScaling={false}
                  style={[styles.statValue, { color: theme.text.level1 }]}
                >
                  {noteItems.length}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.statLabel, { color: theme.text.level4 }]}
                >
                  not
                </Text>
              </View>

              <View
                style={[
                  styles.statDivider,
                  { backgroundColor: theme.ui.level4 },
                ]}
              />

              {/* Liste sayısı */}
              <View style={styles.statItem}>
                <IconSymbol
                  family="Ionicons"
                  name="checkbox"
                  size={14}
                  color={theme.success}
                />
                <Text
                  allowFontScaling={false}
                  style={[styles.statValue, { color: theme.text.level1 }]}
                >
                  {todoLists.length}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.statLabel, { color: theme.text.level4 }]}
                >
                  liste
                </Text>
              </View>

              {/* Progress — sadece todo varsa göster */}
              {totalTodos > 0 && (
                <>
                  <View
                    style={[
                      styles.statDivider,
                      { backgroundColor: theme.ui.level4 },
                    ]}
                  />
                  <View style={[styles.statItem, { flex: 2 }]}>
                    <View style={styles.progressArea}>
                      <View style={styles.progressLabelRow}>
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.statLabel,
                            { color: theme.text.level4 },
                          ]}
                        >
                          tamamlandı
                        </Text>
                        <Text
                          allowFontScaling={false}
                          style={[styles.progressPct, { color: theme.success }]}
                        >
                          %{progressPct}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.progressTrack,
                          { backgroundColor: theme.ui.level4 },
                        ]}
                      >
                        <View
                          style={[
                            styles.progressFill,
                            {
                              backgroundColor: theme.success,
                              width: `${progressPct}%` as any,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  </View>
                </>
              )}
            </View>

            {/* ── Son 3 Öğe Önizlemesi ── */}
            <View style={styles.previewList}>
              {recentItems.map((item) => {
                const isTodo = item.type === "todo";
                const pending = isTodo
                  ? item.todos.filter((t) => !t.done).length
                  : 0;
                const preview = isTodo
                  ? item.todos
                      .filter((t) => !t.done)
                      .slice(0, 1)
                      .map((t) => t.text)
                      .join("") || "Tüm görevler tamamlandı ✓"
                  : item.content || "İçerik yok";

                return (
                  <View
                    key={item.id}
                    style={[
                      styles.previewItem,
                      { backgroundColor: theme.ui.level3 },
                    ]}
                  >
                    {/* Renkli sol çubuk */}
                    <View
                      style={[
                        styles.previewBar,
                        { backgroundColor: item.color },
                      ]}
                    />

                    <View style={styles.previewBody}>
                      {/* Başlık + tip etiketi */}
                      <View style={styles.previewHeaderRow}>
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.previewTitle,
                            { color: theme.text.level1 },
                          ]}
                          numberOfLines={1}
                        >
                          {item.title ||
                            (isTodo ? "Başlıksız Liste" : "Başlıksız Not")}
                        </Text>
                        <View
                          style={[
                            styles.typePill,
                            { backgroundColor: item.color + "22" },
                          ]}
                        >
                          <IconSymbol
                            family="Ionicons"
                            name={
                              isTodo
                                ? "checkbox-outline"
                                : "document-text-outline"
                            }
                            size={10}
                            color={item.color}
                          />
                          {isTodo && pending > 0 && (
                            <Text
                              allowFontScaling={false}
                              style={[
                                styles.typePillText,
                                { color: item.color },
                              ]}
                            >
                              {pending}
                            </Text>
                          )}
                        </View>
                      </View>

                      {/* İçerik önizlemesi */}
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.previewContent,
                          { color: theme.text.level4 },
                        ]}
                        numberOfLines={1}
                      >
                        {preview}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
};

export default NotesCard;

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  wrapper: {
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    paddingBottom: 15,
  },
  card: {
    width: "90%",
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    elevation: 4,
    gap: 10,
  },

  // Header
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 6 },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  title: { fontSize: 16, fontWeight: "800" },
  subtitle: { fontSize: 11, marginTop: 1 },

  // Bekleyen badge
  pendingBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  pendingBadgeText: { fontSize: 10, fontWeight: "800" },

  // Boş state
  emptyBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  emptyText: { fontSize: 13 },

  // Stat Row
  statRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 0,
  },
  statItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  statValue: { fontSize: 16, fontWeight: "800" },
  statLabel: { fontSize: 11 },
  statDivider: { width: 1, height: 20, marginHorizontal: 6 },

  // Progress
  progressArea: { flex: 1, gap: 4 },
  progressLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  progressPct: { fontSize: 11, fontWeight: "800" },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: { height: 4, borderRadius: 2 },

  // Preview list
  previewList: {
    width: "100%",
    justifyContent: "flex-start",
    gap: 8,
    alignItems: "center",
    flexDirection: "row",
  },
  previewItem: {
    width: "32%",
    flexDirection: "row",
    borderRadius: 10,
    overflow: "hidden",
    minHeight: 44,
    alignItems: "center",
  },
  previewBar: { width: 3 },
  previewBody: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 3,
  },
  previewHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  previewTitle: { fontSize: 13, fontWeight: "700", flex: 1 },
  typePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typePillText: { fontSize: 10, fontWeight: "800" },
  previewContent: { fontSize: 11, lineHeight: 15 },
});
