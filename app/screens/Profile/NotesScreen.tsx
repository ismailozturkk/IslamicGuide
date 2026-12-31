import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import { useTheme } from "@/hooks/useTheme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocalUserId } from "@/database/supabase";
import { loadUserList, notesKey } from "@/services/CloudSyncService";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import AddReminderModal from "@/components/AddReminderModal";
import { useReminders } from "@/context/RemindersContext";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// ─── Types ───────────────────────────────────────────────────────────────────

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
  dueDate?: string; // "YYYY-MM-DD" — Hatırlatıcı tarihi (todo için)
  reminderId?: string; // RemindersContext'teki id ile bağlantı
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const NOTE_COLORS = [
  "#6366F1",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#0EA5E9",
];
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

async function loadNotes(): Promise<Note[]> {
  try {
    return await loadUserList<Note>("notes", await getLocalUserId());
  } catch {
    return [];
  }
}
async function saveNotes(notes: Note[]): Promise<void> {
  const key = notesKey(await getLocalUserId());
  await AsyncStorage.setItem(key, JSON.stringify(notes));
}

// ─── Delete Confirm Modal ─────────────────────────────────────────────────────

interface DeleteModalProps {
  visible: boolean;
  onConfirm: () => void;
  onClose: () => void;
  theme: any;
}

const DeleteModal: React.FC<DeleteModalProps> = ({
  visible,
  onConfirm,
  onClose,
  theme,
}) => (
  <Modal
    animationType="fade"
    transparent
    visible={visible}
    onRequestClose={onClose}
  >
    <View style={styles.deleteOverlay}>
      <View
        style={[styles.deleteContent, { backgroundColor: theme.ui.level2 }]}
      >
        <View
          style={[styles.deleteIconWrap, { backgroundColor: theme.ui.level1 }]}
        >
          <IconSymbol
            family="Ionicons"
            name="trash"
            size={32}
            color={theme.error}
          />
        </View>
        <Text
          allowFontScaling={false}
          style={[styles.deleteTitle, { color: theme.text.level1 }]}
        >
          Notu Sil
        </Text>
        <Text
          allowFontScaling={false}
          style={[styles.deleteMsg, { color: theme.text.level3 }]}
        >
          Bu notu silmek istediğine emin misin? Bu işlem geri alınamaz.
        </Text>
        <View style={styles.deleteBtns}>
          <TouchableOpacity
            style={[
              styles.deleteCancelBtn,
              { backgroundColor: theme.ui.level3 },
            ]}
            onPress={onClose}
          >
            <Text
              allowFontScaling={false}
              style={[styles.deleteCancelText, { color: theme.text.level1 }]}
            >
              İptal
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.deleteConfirmBtn, { backgroundColor: theme.error }]}
            onPress={onConfirm}
          >
            <Text allowFontScaling={false} style={styles.deleteConfirmText}>
              Sil
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </Modal>
);

// ─── Empty State ──────────────────────────────────────────────────────────────

const EmptyState = ({ tab, theme }: { tab: NoteType; theme: any }) => (
  <View style={{ alignItems: "center", marginTop: 80, gap: 12 }}>
    <IconSymbol
      family="Ionicons"
      name={tab === "note" ? "document-text-outline" : "checkbox-outline"}
      size={56}
      color={theme.text.level5}
    />
    <Text
      allowFontScaling={false}
      style={{ color: theme.text.level4, fontSize: 16, fontWeight: "600" }}
    >
      {tab === "note" ? "Henüz not yok" : "Henüz yapılacak yok"}
    </Text>
    <Text
      allowFontScaling={false}
      style={{
        color: theme.text.level5,
        fontSize: 13,
        textAlign: "center",
        paddingHorizontal: 40,
      }}
    >
      {tab === "note"
        ? "Sağ alttaki + butonuyla yeni bir not ekle"
        : "Sağ alttaki + butonuyla yeni bir yapılacak listesi ekle"}
    </Text>
  </View>
);

// ─── Note Card ────────────────────────────────────────────────────────────────

interface NoteCardProps {
  note: Note;
  theme: any;
  onPress: () => void;
  onDelete: () => void;
}

const NoteCard: React.FC<NoteCardProps> = ({
  note,
  theme,
  onPress,
  onDelete,
}) => {
  const activeTodos = note.todos.filter((t) => !t.done);
  const doneTodos = note.todos.filter((t) => t.done);
  const progress = note.todos.length ? doneTodos.length / note.todos.length : 0;

  return (
    <TouchableOpacity
      style={[
        styles.card,
        { backgroundColor: theme.ui.level2, borderColor: note.color + "44" },
      ]}
      onPress={onPress}
      activeOpacity={0.78}
    >
      {/* Sol renk çubuğu */}
      <View style={[styles.cardBar, { backgroundColor: note.color }]} />

      {/* İçerik alanı */}
      <View style={styles.cardBody}>
        {/* Başlık + silme ikonu */}
        <View style={styles.cardHeader}>
          <Text
            allowFontScaling={false}
            style={[styles.cardTitle, { color: theme.text.level1 }]}
            numberOfLines={1}
          >
            {note.title ||
              (note.type === "note" ? "Başlıksız Not" : "Başlıksız Liste")}
          </Text>
          <TouchableOpacity
            onPress={onDelete}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <IconSymbol
              family="Ionicons"
              name="trash-outline"
              size={16}
              color={theme.text.level4}
            />
          </TouchableOpacity>
        </View>

        {/* dueDate badge */}
        {note.dueDate && (
          <View style={[styles.dueDateBadge, { backgroundColor: note.color + "22" }]}>
            <IconSymbol family="Ionicons" name="calendar-outline" size={11} color={note.color} />
            <Text allowFontScaling={false} style={[styles.dueDateText, { color: note.color }]}>
              {new Date(note.dueDate + "T12:00:00").toLocaleDateString("tr-TR", {
                day: "numeric", month: "short",
              })}
            </Text>
          </View>
        )}

        {note.type === "note" ? (
          <Text
            allowFontScaling={false}
            style={[styles.cardContent, { color: theme.text.level3 }]}
            numberOfLines={2}
          >
            {note.content || "İçerik yok"}
          </Text>
        ) : (
          <>
            {activeTodos.slice(0, 3).map((todo) => (
              <View key={todo.id} style={styles.todoPreviewRow}>
                <IconSymbol
                  family="Ionicons"
                  name="ellipse-outline"
                  size={13}
                  color={note.color}
                />
                <Text
                  allowFontScaling={false}
                  style={[styles.todoPreviewText, { color: theme.text.level2 }]}
                  numberOfLines={1}
                >
                  {todo.text}
                </Text>
              </View>
            ))}
            {activeTodos.length > 3 && (
              <Text
                allowFontScaling={false}
                style={{ color: theme.text.level4, fontSize: 11, marginTop: 2 }}
              >
                +{activeTodos.length - 3} yapılacak daha…
              </Text>
            )}
            {doneTodos.length > 0 && (
              <Text
                allowFontScaling={false}
                style={{
                  color: note.color,
                  fontSize: 11,
                  marginTop: 4,
                  fontWeight: "600",
                }}
              >
                ✓ {doneTodos.length} tamamlandı
              </Text>
            )}
            {note.todos.length > 0 && (
              <View
                style={[
                  styles.progressTrack,
                  { backgroundColor: theme.ui.level3 },
                ]}
              >
                <View
                  style={[
                    styles.progressFill,
                    {
                      backgroundColor: note.color,
                      width: `${progress * 100}%` as any,
                    },
                  ]}
                />
              </View>
            )}
          </>
        )}

        <Text
          allowFontScaling={false}
          style={[styles.cardDate, { color: theme.text.level5 }]}
        >
          {new Date(note.updatedAt).toLocaleDateString("tr-TR", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

// ─── Edit / Create Modal ──────────────────────────────────────────────────────

interface EditModalProps {
  visible: boolean;
  initialNote?: Note | null;
  defaultType: NoteType;
  theme: any;
  onSave: (note: Note) => void;
  onClose: () => void;
}

const EditModal: React.FC<EditModalProps> = ({
  visible,
  initialNote,
  defaultType,
  theme,
  onSave,
  onClose,
}) => {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [color, setColor] = useState(NOTE_COLORS[0]);
  const [type, setType] = useState<NoteType>(defaultType);
  const [newTodoText, setNewTodoText] = useState("");
  const [dueDate, setDueDate] = useState<string | undefined>(undefined);
  const [reminderModalVisible, setReminderModalVisible] = useState(false);
  const todoInputRef = useRef<TextInput>(null);
  const { addReminder, removeReminder } = useReminders();

  // ─── Tarih yardımcıları ─────────────────────────────────────────────────────
  const todayStr = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  })();
  const MONTHS_TR = ["Oca","Şub","Mar","Nis","May","Haz","Tem","Ağu","Eyl","Eki","Kas","Ara"];
  const dateLabel = dueDate
    ? (() => { const d = new Date(dueDate + "T12:00:00"); return `${d.getDate()} ${MONTHS_TR[d.getMonth()]}`; })()
    : "Tarih Seç";

  useEffect(() => {
    if (visible) {
      if (initialNote) {
        setTitle(initialNote.title);
        setContent(initialNote.content);
        setTodos(initialNote.todos.map((t) => ({ ...t })));
        setColor(initialNote.color);
        setType(initialNote.type);
        setDueDate(initialNote.dueDate);
      } else {
        setTitle("");
        setContent("");
        setTodos([]);
        setColor(NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)]);
        setType(defaultType);
        setDueDate(undefined);
      }
      setNewTodoText("");
    }
  }, [visible, initialNote, defaultType]);

  const addTodo = () => {
    if (!newTodoText.trim()) return;
    setTodos((prev) => [
      ...prev,
      { id: uid(), text: newTodoText.trim(), done: false },
    ]);
    setNewTodoText("");
    setTimeout(() => todoInputRef.current?.focus(), 50);
  };

  const toggleTodo = (id: string) =>
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    );

  const deleteTodo = (id: string) =>
    setTodos((prev) => prev.filter((t) => t.id !== id));

  const handleSave = async () => {
    const now = Date.now();

    // Tipe göre gereksiz alanları temizle
    const cleanContent = type === "note" ? content : "";
    // Yazılıp "ekle"ye basılmamış madde de kaydedilir.
    const pendingTodo = newTodoText.trim();
    const cleanTodos =
      type === "todo"
        ? pendingTodo
          ? [...todos, { id: uid(), text: pendingTodo, done: false }]
          : todos
        : [];
    const cleanDueDate = type === "todo" ? dueDate : undefined;

    const note: Note = initialNote
      ? { ...initialNote, title, content: cleanContent, todos: cleanTodos, color, type, updatedAt: now, dueDate: cleanDueDate }
      : {
          id: uid(),
          type,
          title,
          content: cleanContent,
          todos: cleanTodos,
          color,
          createdAt: now,
          updatedAt: now,
          dueDate: cleanDueDate,
        };

    // dueDate değiştiyse veya tip note'a çevrildiyse eski reminder'i kaldır
    if (initialNote?.reminderId) {
      await removeReminder(initialNote.reminderId);
      note.reminderId = undefined;
    }
    // Yeni dueDate varsa ve todo tipiyse reminder ekle
    if (cleanDueDate && type === "todo") {
      const r = await addReminder({
        title: title || "Yapılacak",
        date: cleanDueDate,
        color,
        type: "todo",
        noteId: note.id,
      });
      note.reminderId = r.id;
    }

    onSave(note);
  };

  // Boşluğa ya da geri tuşuna yanlışlıkla basınca yazılanlar kaybolmasın.
  const requestClose = () => {
    const before = initialNote ?? { title: "", content: "", todos: [], dueDate: undefined };
    const dirty =
      title !== before.title ||
      content !== before.content ||
      newTodoText.trim() !== "" ||
      dueDate !== before.dueDate ||
      JSON.stringify(todos) !== JSON.stringify(before.todos) ||
      (!!initialNote && (color !== initialNote.color || type !== initialNote.type));
    if (!dirty) {
      onClose();
      return;
    }
    Alert.alert("Kaydedilmemiş değişiklikler", "Yazdıklarınız kaydedilsin mi?", [
      { text: "Düzenlemeye dön", style: "cancel" },
      { text: "Kaydetme", style: "destructive", onPress: onClose },
      { text: "Kaydet", onPress: handleSave },
    ]);
  };

  const activeTodos = todos.filter((t) => !t.done);
  const doneTodos = todos.filter((t) => t.done);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={requestClose}
    >
      {/*
        FIX: KeyboardAvoidingView sarmalı eklendi.
        Klavye açıldığında "Kaydet" butonu ve input alanı ekran dışına kaymasın diye.
      */}
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={requestClose} />

        <View style={[styles.editSheet, { backgroundColor: theme.ui.level2 }]}>
          <View style={[styles.handle, { backgroundColor: theme.ui.level4 }]} />

          {/* Tip seçici */}
          <View
            style={[styles.typeSwitch, { backgroundColor: theme.ui.level3 }]}
          >
            {(["note", "todo"] as NoteType[]).map((t) => (
              <TouchableOpacity
                key={t}
                style={[
                  styles.typeBtn,
                  type === t && { backgroundColor: color },
                ]}
                onPress={() => setType(t)}
              >
                <IconSymbol
                  family="Ionicons"
                  name={t === "note" ? "document-text" : "checkbox"}
                  size={14}
                  color={type === t ? "#fff" : theme.text.level3}
                />
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.typeBtnText,
                    { color: type === t ? "#fff" : theme.text.level3 },
                  ]}
                >
                  {t === "note" ? "Not" : "Yapılacak"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Renk paleti */}
          <View style={styles.colorRow}>
            {NOTE_COLORS.map((c) => (
              <TouchableOpacity
                key={c}
                style={[
                  styles.colorDot,
                  { backgroundColor: c },
                  color === c && styles.colorDotSelected,
                ]}
                onPress={() => setColor(c)}
              />
            ))}
          </View>

          {/* Başlık */}
          <TextInput
            allowFontScaling={false}
            style={[
              styles.titleInput,
              { color: theme.text.level1, borderBottomColor: color },
            ]}
            placeholder="Başlık"
            placeholderTextColor={theme.text.level4}
            value={title}
            onChangeText={setTitle}
          />

          {/* dueDate seçici — sadece todo tipinde göster */}
          {type === "todo" && (
            <TouchableOpacity
              onPress={() => setReminderModalVisible(true)}
              style={[
                styles.dueDatePicker,
                { backgroundColor: dueDate ? color + "22" : theme.ui.level3, borderColor: dueDate ? color : theme.ui.level4 },
              ]}
            >
              <IconSymbol
                family="Ionicons"
                name="calendar-outline"
                size={16}
                color={dueDate ? color : theme.text.level4}
              />
              <Text allowFontScaling={false} style={{ color: dueDate ? color : theme.text.level4, fontSize: 13, fontWeight: "600", flex: 1 }}>
                {dateLabel}
              </Text>
              {dueDate && (
                <TouchableOpacity onPress={() => setDueDate(undefined)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <IconSymbol family="Ionicons" name="close-circle" size={16} color={theme.text.level4} />
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          )}

          {type === "note" ? (
            /* ── Normal Not ── */
            <TextInput
              allowFontScaling={false}
              style={[
                styles.contentInput,
                { color: theme.text.level2, backgroundColor: theme.ui.level3 },
              ]}
              placeholder="Notunuzu buraya yazın…"
              placeholderTextColor={theme.text.level4}
              multiline
              value={content}
              onChangeText={setContent}
              textAlignVertical="top"
            />
          ) : (
            /* ── Yapılacak Listesi ── */
            <View style={styles.todoContainer}>
              {/*
                FIX: ScrollView flex:1 + nestedScrollEnabled ile todo listesi
                uzadığında editSheet dışına taşmıyor.
              */}
              <ScrollView
                style={styles.todoScroll}
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
              >
                {activeTodos.length > 0 && (
                  <>
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.sectionLabel,
                        { color: theme.text.level4 },
                      ]}
                    >
                      YAPILACAKLAR
                    </Text>
                    {activeTodos.map((item) => (
                      <View key={item.id} style={styles.todoRow}>
                        <TouchableOpacity onPress={() => toggleTodo(item.id)}>
                          <IconSymbol
                            family="Ionicons"
                            name="ellipse-outline"
                            size={22}
                            color={color}
                          />
                        </TouchableOpacity>
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.todoItemText,
                            { color: theme.text.level1, flex: 1 },
                          ]}
                        >
                          {item.text}
                        </Text>
                        <TouchableOpacity onPress={() => deleteTodo(item.id)}>
                          <IconSymbol
                            family="Ionicons"
                            name="close"
                            size={16}
                            color={theme.text.level4}
                          />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </>
                )}

                {doneTodos.length > 0 && (
                  <>
                    <View
                      style={[
                        styles.doneDivider,
                        { borderColor: theme.ui.level4 },
                      ]}
                    >
                      <Text
                        allowFontScaling={false}
                        style={[styles.sectionLabel, { color: color }]}
                      >
                        YAPILANLAR
                      </Text>
                    </View>
                    {doneTodos.map((item) => (
                      <View key={item.id} style={styles.todoRow}>
                        <TouchableOpacity onPress={() => toggleTodo(item.id)}>
                          <IconSymbol
                            family="Ionicons"
                            name="checkmark-circle"
                            size={22}
                            color={color}
                          />
                        </TouchableOpacity>
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.todoItemText,
                            {
                              color: theme.text.level4,
                              flex: 1,
                              textDecorationLine: "line-through",
                            },
                          ]}
                        >
                          {item.text}
                        </Text>
                        <TouchableOpacity onPress={() => deleteTodo(item.id)}>
                          <IconSymbol
                            family="Ionicons"
                            name="close"
                            size={16}
                            color={theme.text.level4}
                          />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </>
                )}
              </ScrollView>

              {/* Yeni madde ekleme */}
              <View
                style={[
                  styles.addTodoRow,
                  {
                    borderColor: color + "66",
                    backgroundColor: theme.ui.level3,
                  },
                ]}
              >
                <TextInput
                  ref={todoInputRef}
                  allowFontScaling={false}
                  style={[styles.addTodoInput, { color: theme.text.level1 }]}
                  placeholder="Yeni madde ekle…"
                  placeholderTextColor={theme.text.level4}
                  value={newTodoText}
                  onChangeText={setNewTodoText}
                  onSubmitEditing={addTodo}
                  returnKeyType="done"
                  // FIX: submitBehavior → blurOnSubmit=false ile aynı etki, daha stabil
                  blurOnSubmit={false}
                />
                <TouchableOpacity
                  onPress={addTodo}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <IconSymbol
                    family="Ionicons"
                    name="add-circle"
                    size={26}
                    color={color}
                  />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Kaydet */}
          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: color }]}
            onPress={handleSave}
          >
            <Text allowFontScaling={false} style={styles.saveBtnText}>
              Kaydet
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* Hatırlatıcı Tarih Modalı */}
      <AddReminderModal
        visible={reminderModalVisible}
        initialDate={dueDate || todayStr}
        initialTitle={title}
        initialColor={color}
        onClose={() => setReminderModalVisible(false)}
        onSaved={() => setReminderModalVisible(false)}
        onDateSelected={(d) => {
          setDueDate(d);
          setReminderModalVisible(false);
        }}
        theme={theme}
      />
    </Modal>
  );
};

// ─── Main Screen ──────────────────────────────────────────────────────────────

const NotesScreen = () => {
  const theme = useTheme();
  const { removeReminder } = useReminders();
  const [notes, setNotes] = useState<Note[]>([]);
  const [tab, setTab] = useState<NoteType>("note");
  const [modalVisible, setModalVisible] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadNotes().then(setNotes);
    }, []),
  );

  const persist = useCallback((updated: Note[]) => {
    setNotes(updated);
    saveNotes(updated).catch((e) =>
      console.error("Not kaydı başarısız:", e),
    );
  }, []);

  const handleSave = (note: Note) => {
    const updated = notes.some((n) => n.id === note.id)
      ? notes.map((n) => (n.id === note.id ? note : n))
      : [note, ...notes];
    persist(updated);
    setModalVisible(false);
    setEditingNote(null);
  };

  const requestDelete = (id: string) => {
    setDeleteTargetId(id);
    setDeleteModalVisible(true);
  };

  const confirmDelete = () => {
    if (deleteTargetId) {
      // İlişkili hatırlatıcıyı da temizle
      const target = notes.find((n) => n.id === deleteTargetId);
      if (target?.reminderId) {
        removeReminder(target.reminderId).catch(() => {});
      }
      persist(notes.filter((n) => n.id !== deleteTargetId));
    }
    setDeleteModalVisible(false);
    setDeleteTargetId(null);
  };

  const openNew = () => {
    setEditingNote(null);
    setModalVisible(true);
  };

  const openEdit = (note: Note) => {
    setEditingNote(note);
    setModalVisible(true);
  };

  const filtered = notes.filter((n) => n.type === tab);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.ui.level1 }]}
      edges={["top"]}
    >
      <RamadanPattern opacity={0.25} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <IconSymbol
            family="Ionicons"
            name="chevron-back"
            size={24}
            color={theme.text.level1}
          />
        </TouchableOpacity>
        <Text
          allowFontScaling={false}
          style={[styles.headerTitle, { color: theme.text.level1 }]}
        >
          Notlarım
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Tab Bar */}
      <View style={[styles.tabBar, { backgroundColor: theme.ui.level2 }]}>
        {[
          { key: "note" as NoteType, label: "Notlar", icon: "document-text" },
          { key: "todo" as NoteType, label: "Yapılacaklar", icon: "checkbox" },
        ].map((t) => {
          const isActive = tab === t.key;
          const count = notes.filter((n) => n.type === t.key).length;
          return (
            <TouchableOpacity
              key={t.key}
              style={[
                styles.tabBtn,
                isActive && { backgroundColor: theme.accent },
              ]}
              onPress={() => setTab(t.key)}
            >
              <IconSymbol
                family="Ionicons"
                name={t.icon as any}
                size={16}
                color={isActive ? "#fff" : theme.text.level3}
              />
              <Text
                allowFontScaling={false}
                style={[
                  styles.tabBtnText,
                  { color: isActive ? "#fff" : theme.text.level3 },
                ]}
              >
                {t.label}
              </Text>
              {count > 0 && (
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor: isActive
                        ? "#ffffff44"
                        : theme.accent + "33",
                    },
                  ]}
                >
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.badgeText,
                      { color: isActive ? "#fff" : theme.accent },
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Liste */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<EmptyState tab={tab} theme={theme} />}
        renderItem={({ item }) => (
          <NoteCard
            note={item}
            theme={theme}
            onPress={() => openEdit(item)}
            onDelete={() => requestDelete(item.id)}
          />
        )}
      />

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: theme.accent }]}
        onPress={openNew}
        activeOpacity={0.85}
      >
        <IconSymbol family="Ionicons" name="add" size={28} color="#fff" />
      </TouchableOpacity>

      {/* Edit/Create Modal */}
      <EditModal
        visible={modalVisible}
        initialNote={editingNote}
        defaultType={tab}
        theme={theme}
        onSave={handleSave}
        onClose={() => {
          setModalVisible(false);
          setEditingNote(null);
        }}
      />

      {/* Delete Confirm Modal */}
      <DeleteModal
        visible={deleteModalVisible}
        onConfirm={confirmDelete}
        onClose={() => {
          setDeleteModalVisible(false);
          setDeleteTargetId(null);
        }}
        theme={theme}
      />
    </SafeAreaView>
  );
};

export default NotesScreen;

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1 },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: { width: 40, height: 40, justifyContent: "center" },
  headerTitle: { fontSize: 20, fontWeight: "800" },

  // Tabs
  tabBar: {
    flexDirection: "row",
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 4,
    gap: 4,
    marginBottom: 12,
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  tabBtnText: { fontSize: 13, fontWeight: "700" },
  badge: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 8 },
  badgeText: { fontSize: 10, fontWeight: "800" },

  // List
  list: { paddingHorizontal: 16, paddingBottom: 100, gap: 12 },

  // Card
  card: {
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    overflow: "hidden",
  },
  cardBar: { width: 4 },
  // FIX: Ayrı `cardBody` eklendi — paddingLeft ile bar'dan boşluk bırakıyor,
  // paddingRight de sağda tutarlı.
  cardBody: {
    flex: 1,
    paddingLeft: 10,
    paddingRight: 12,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
    paddingTop: 12,
  },
  cardTitle: { fontSize: 15, fontWeight: "700", flex: 1, marginRight: 8 },
  cardContent: { fontSize: 13, lineHeight: 18, marginBottom: 6 },
  cardDate: { fontSize: 10, marginTop: 8, paddingBottom: 10 },
  todoPreviewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 3,
  },
  todoPreviewText: { fontSize: 13, flex: 1 },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    marginTop: 6,
    marginBottom: 2,
    overflow: "hidden",
  },
  progressFill: { height: 3, borderRadius: 2 },

  // FAB
  fab: {
    position: "absolute",
    bottom: 32,
    right: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    justifyContent: "center",
    alignItems: "center",
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },

  // Edit Modal
  // FIX: overlay artık Pressable değil — KeyboardAvoidingView tarafından yönetiliyor.
  overlay: {
    flex: 1,
    backgroundColor: "#00000088",
    justifyContent: "flex-end",
  },
  editSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    paddingBottom: 36,
    // FIX: flex:1 kaldırıldı — maxHeight ile birlikte kullanıldığında layout kayması
    // yaratıyordu. Bunun yerine sadece maxHeight kullanılıyor.
    maxHeight: "92%",
    gap: 12,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 4,
  },

  // Type switch
  typeSwitch: { flexDirection: "row", borderRadius: 12, padding: 4, gap: 4 },
  typeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
  },
  typeBtnText: { fontSize: 13, fontWeight: "700" },

  // Color palette
  colorRow: { flexDirection: "row", gap: 10, justifyContent: "center" },
  colorDot: { width: 26, height: 26, borderRadius: 13 },
  colorDotSelected: {
    borderWidth: 3,
    borderColor: "#fff",
    transform: [{ scale: 1.15 }],
  },

  // Title input
  titleInput: {
    fontSize: 18,
    fontWeight: "700",
    borderBottomWidth: 2,
    paddingVertical: 8,
    paddingHorizontal: 2,
  },

  // Content input (note type)
  contentInput: {
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    lineHeight: 20,
    // FIX: Sabit minHeight/maxHeight çakışması giderildi — flex kaldırıldı,
    // yalnızca minHeight ile alt sınır belirlendi.
    minHeight: 120,
    maxHeight: 200,
  },

  // Todo container
  // FIX: todoContainer ile todo alanı sabit yüksekliğe bağlanmadı;
  // ScrollView içinde flexGrow ile büyüyor, addTodoRow her zaman altta kalıyor.
  todoContainer: {
    gap: 8,
  },
  todoScroll: {
    maxHeight: 240,
  },

  // Todo section labels
  sectionLabel: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginBottom: 4,
    marginTop: 4,
  },
  doneDivider: {
    borderTopWidth: 1,
    marginTop: 8,
    marginBottom: 4,
    paddingTop: 6,
  },

  // Todo items
  todoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 5,
  },
  todoItemText: { fontSize: 14 },

  // Add todo row
  addTodoRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  addTodoInput: { flex: 1, fontSize: 14, paddingVertical: 8 },

  // Save button
  saveBtn: { paddingVertical: 14, borderRadius: 16, alignItems: "center" },
  saveBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },

  // Delete Modal
  deleteOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  deleteContent: {
    width: "80%",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    elevation: 5,
  },
  deleteIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  deleteTitle: { fontSize: 20, fontWeight: "800", marginBottom: 8 },
  deleteMsg: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
  },
  deleteBtns: { flexDirection: "row", width: "100%", gap: 10 },
  deleteCancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
  },
  deleteCancelText: { fontWeight: "700", fontSize: 15 },
  deleteConfirmBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
  },
  deleteConfirmText: { color: "#fff", fontWeight: "700", fontSize: 15 },

  // dueDate stilleri
  dueDateBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    alignSelf: "flex-start",
    marginBottom: 4,
  },
  dueDateText: { fontSize: 11, fontWeight: "700" },
  dueDatePicker: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
});
