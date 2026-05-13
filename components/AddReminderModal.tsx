/**
 * AddReminderModal
 * ──────────────────
 * Hem NotesScreen hem IslamicCalendar'dan kullanılır.
 * Tarih, saat, başlık, renk seçimi + telefon takvimine kayıt.
 */

import IconSymbol from "@/components/IconSymbol";
import { useReminders } from "@/context/RemindersContext";
import * as Calendar from "expo-calendar";
import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Toast from "react-native-toast-message";

// ─── Renk paleti ──────────────────────────────────────────────────────────────
const REMINDER_COLORS = [
  "#6366F1",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#0EA5E9",
  "#F97316",
];

const MONTHS_TR = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];

interface AddReminderModalProps {
  visible: boolean;
  initialDate?: string; // "YYYY-MM-DD"
  initialTitle?: string;
  initialColor?: string;
  noteId?: string;       // Todo notu ile bağlantı için
  onClose: () => void;
  onSaved?: () => void;
  onDateSelected?: (date: string) => void; // ← Yeni: tarih seçilince
  theme: any;
}

const AddReminderModal: React.FC<AddReminderModalProps> = ({
  visible,
  initialDate,
  initialTitle,
  initialColor,
  noteId,
  onClose,
  onSaved,
  onDateSelected,
  theme,
}) => {
  const { addReminder } = useReminders();

  const todayStr = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  })();

  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayStr);
  const [time, setTime] = useState("09:00");
  const [color, setColor] = useState(REMINDER_COLORS[0]);
  const [addToPhone, setAddToPhone] = useState(false);
  const [saving, setSaving] = useState(false);

  // DatePicker yerine basit +1/-1 gün kontrolü (expo-calendar gereksinimi yok)
  const [dateObj, setDateObj] = useState(new Date());

  useEffect(() => {
    if (visible) {
      setTitle(initialTitle || "");
      const base = initialDate || todayStr;
      setDate(base);
      setDateObj(new Date(base + "T12:00:00"));
      setColor(initialColor || REMINDER_COLORS[0]);
      setTime("09:00");
      setAddToPhone(false);
    }
  }, [visible, initialDate, initialTitle, initialColor]);

  const shiftDay = (delta: number) => {
    const d = new Date(dateObj);
    d.setDate(d.getDate() + delta);
    setDateObj(d);
    const str = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    setDate(str);
  };

  const dateLabel = `${dateObj.getDate()} ${MONTHS_TR[dateObj.getMonth()]} ${dateObj.getFullYear()}`;

  /* ── Telefon takvimi izni ── */
  const requestCalendarPermission = async (): Promise<boolean> => {
    const { status } = await Calendar.requestCalendarPermissionsAsync();
    return status === "granted";
  };

  const getOrCreateCalendar = async (): Promise<string | null> => {
    try {
      const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
      // Uygulama özel takvimi bul
      const existing = calendars.find((c) => c.title === "Islamic Guide");
      if (existing) return existing.id;

      // Yoksa oluştur
      const defaultCalendar = await Calendar.getDefaultCalendarAsync();
      const newId = await Calendar.createCalendarAsync({
        title: "Islamic Guide",
        color: "#6366F1",
        entityType: Calendar.EntityTypes.EVENT,
        sourceId: defaultCalendar.source?.id,
        source: defaultCalendar.source,
        name: "IslamicGuide",
        ownerAccount: "personal",
        accessLevel: Calendar.CalendarAccessLevel.OWNER,
      });
      return newId;
    } catch {
      return null;
    }
  };

  const createPhoneCalendarEvent = async (): Promise<string | undefined> => {
    try {
      const granted = await requestCalendarPermission();
      if (!granted) {
        Alert.alert(
          "İzin Gerekli",
          "Telefon takvimine eklemek için takvim iznine ihtiyaç var."
        );
        return undefined;
      }
      const calId = await getOrCreateCalendar();
      if (!calId) return undefined;

      const [h, m] = time.split(":").map(Number);
      const startDate = new Date(date + "T12:00:00");
      startDate.setHours(h, m, 0, 0);
      const endDate = new Date(startDate.getTime() + 60 * 60 * 1000); // +1 saat

      const eventId = await Calendar.createEventAsync(calId, {
        title,
        startDate,
        endDate,
        notes: `Islamic Guide'dan eklendi`,
        alarms: [{ relativeOffset: -30 }], // 30dk önce bildirim
      });
      return eventId;
    } catch (e) {
      console.error("Takvim ekleme hatası:", e);
      return undefined;
    }
  };

  /* ── Kaydet ── */
  const handleSave = async () => {
    if (!title.trim()) {
      Toast.show({ type: "error", text1: "Başlık boş olamaz." });
      return;
    }
    setSaving(true);
    let calendarEventId: string | undefined;
    if (addToPhone) {
      calendarEventId = await createPhoneCalendarEvent();
    }

    await addReminder({
      title: title.trim(),
      date,
      time,
      color,
      type: noteId ? "todo" : "event",
      noteId,
      calendarEventId,
    });

    // Hatırlatıcı kaydedildi — tarihi dışarıya bildir
    onDateSelected?.(date);

    setSaving(false);
    Toast.show({
      type: "success",
      text1: "Hatırlatıcı eklendi ✓",
      text2: addToPhone && calendarEventId
        ? "Telefon takvimine de kaydedildi."
        : undefined,
    });
    onSaved?.();
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: theme.ui.level2 }]}>
          {/* Handle */}
          <View style={[styles.handle, { backgroundColor: theme.ui.level4 }]} />

          <Text allowFontScaling={false} style={[styles.sheetTitle, { color: theme.text.level1 }]}>
            Hatırlatıcı Ekle
          </Text>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Başlık */}
            <TextInput
              allowFontScaling={false}
              style={[styles.input, { color: theme.text.level1, backgroundColor: theme.ui.level3, borderColor: color }]}
              placeholder="Hatırlatıcı başlığı..."
              placeholderTextColor={theme.text.level4}
              value={title}
              onChangeText={setTitle}
            />

            {/* Tarih seçici */}
            <View style={[styles.dateRow, { backgroundColor: theme.ui.level3 }]}>
              <TouchableOpacity onPress={() => shiftDay(-1)} style={styles.arrowBtn}>
                <IconSymbol family="Ionicons" name="chevron-back" size={18} color={theme.accent} />
              </TouchableOpacity>
              <View style={{ flex: 1, alignItems: "center" }}>
                <Text allowFontScaling={false} style={[styles.dateLabel, { color: theme.text.level1 }]}>
                  {dateLabel}
                </Text>
                <Text allowFontScaling={false} style={[styles.dateSub, { color: theme.text.level4 }]}>
                  {new Date(date + "T12:00:00").toLocaleDateString("tr-TR", { weekday: "long" })}
                </Text>
              </View>
              <TouchableOpacity onPress={() => shiftDay(1)} style={styles.arrowBtn}>
                <IconSymbol family="Ionicons" name="chevron-forward" size={18} color={theme.accent} />
              </TouchableOpacity>
            </View>

            {/* Saat seçici */}
            <View style={styles.timeRow}>
              <Text allowFontScaling={false} style={[styles.timeLabel, { color: theme.text.level3 }]}>
                Saat:
              </Text>
              {["07:00", "09:00", "12:00", "18:00", "21:00"].map((t) => (
                <TouchableOpacity
                  key={t}
                  onPress={() => setTime(t)}
                  style={[
                    styles.timePill,
                    {
                      backgroundColor: time === t ? color : theme.ui.level3,
                      borderColor: time === t ? color : "transparent",
                    },
                  ]}
                >
                  <Text
                    allowFontScaling={false}
                    style={{ fontSize: 11, color: time === t ? "#fff" : theme.text.level3, fontWeight: "600" }}
                  >
                    {t}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Renk */}
            <View style={styles.colorRow}>
              {REMINDER_COLORS.map((c) => (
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

            {/* Telefon takvimi toggle */}
            <View style={[styles.toggleRow, { backgroundColor: theme.ui.level3 }]}>
              <IconSymbol
                family="Ionicons"
                name="calendar"
                size={18}
                color={addToPhone ? color : theme.text.level4}
              />
              <View style={{ flex: 1 }}>
                <Text allowFontScaling={false} style={[styles.toggleTitle, { color: theme.text.level1 }]}>
                  Telefon Takvimine Ekle
                </Text>
                <Text allowFontScaling={false} style={[styles.toggleSub, { color: theme.text.level4 }]}>
                  {Platform.OS === "android"
                    ? 'Google Calendar\'a "Islamic Guide" takvimiyle eklenir'
                    : 'Apple Calendar\'a eklenir'}
                </Text>
              </View>
              <Switch
                value={addToPhone}
                onValueChange={setAddToPhone}
                trackColor={{ false: theme.ui.level4, true: color }}
                thumbColor={addToPhone ? "#fff" : theme.text.level5}
              />
            </View>

            {/* Kaydet butonu */}
            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: color }]}
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.8}
            >
              <IconSymbol family="Ionicons" name="checkmark-circle" size={18} color="#fff" />
              <Text allowFontScaling={false} style={styles.saveBtnText}>
                {saving ? "Kaydediliyor..." : "Hatırlatıcıyı Kaydet"}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default AddReminderModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "#00000077",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    paddingBottom: 36,
    gap: 14,
    maxHeight: "90%",
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 4,
  },
  input: {
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 12,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    padding: 10,
    marginBottom: 12,
  },
  arrowBtn: { padding: 8 },
  dateLabel: { fontSize: 16, fontWeight: "700" },
  dateSub: { fontSize: 11, marginTop: 2 },

  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
    marginBottom: 14,
  },
  timeLabel: { fontSize: 12, fontWeight: "600" },
  timePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },

  colorRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
    flexWrap: "wrap",
  },
  colorDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  colorDotSelected: {
    borderWidth: 3,
    borderColor: "#fff",
    transform: [{ scale: 1.2 }],
  },

  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    marginBottom: 16,
  },
  toggleTitle: { fontSize: 14, fontWeight: "700" },
  toggleSub: { fontSize: 11, marginTop: 2 },

  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 15,
    borderRadius: 16,
  },
  saveBtnText: { color: "#fff", fontSize: 15, fontWeight: "800" },
});
