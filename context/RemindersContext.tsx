/**
 * RemindersContext
 * ─────────────────
 * Hatırlatıcı verilerini AsyncStorage'da userId ile depolar.
 * IslamicCalendar ve NotesScreen bu context'i kullanarak ortak veriyi okur/yazar.
 */

import { useAuth } from "@/context/AuthContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { onReminderAdded, onReminderRemoved } from "@/services/NotificationManager";
import { loadUserList, remindersKey } from "@/services/CloudSyncService";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface Reminder {
  id: string;
  title: string;
  date: string; // "YYYY-MM-DD"
  time?: string; // "HH:MM" opsiyonel
  color: string;
  type: "note" | "event" | "todo";
  noteId?: string; // Not ile bağlantı
  calendarEventId?: string; // expo-calendar event id
}

interface RemindersContextType {
  reminders: Reminder[];
  addReminder: (r: Omit<Reminder, "id">) => Promise<Reminder>;
  removeReminder: (id: string) => Promise<void>;
  updateReminder: (id: string, updates: Partial<Reminder>) => Promise<void>;
  /** Tüm hatırlatıcıları topluca değiştirir (örn. buluttan geri yükleme). */
  replaceAllReminders: (list: Reminder[]) => void;
  getRemindersForDate: (date: string) => Reminder[];
  getMarkedDates: () => Record<string, { dots: { key: string; color: string }[] }>;
}

// ─── Context ──────────────────────────────────────────────────────────────────
const RemindersContext = createContext<RemindersContextType>({
  reminders: [],
  addReminder: async () => ({ id: "", title: "", date: "", color: "", type: "event" }),
  removeReminder: async () => {},
  updateReminder: async () => {},
  replaceAllReminders: () => {},
  getRemindersForDate: () => [],
  getMarkedDates: () => ({}),
});

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

/** Zamanı gelmemiş hatırlatıcıların bildirimlerini yeniden planlar. */
function rescheduleFuture(list: Reminder[]) {
  const now = new Date();
  list.forEach((r) => {
    if (!r.time || !r.date) return;
    const [h, m] = r.time.split(":").map(Number);
    const [yr, mo, dy] = r.date.split("-").map(Number);
    if (new Date(yr, mo - 1, dy, h, m) > now) onReminderAdded(r).catch(() => {});
  });
}

// ─── Provider ─────────────────────────────────────────────────────────────────
export const RemindersProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { ready, storageUserId } = useAuth();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  // Bellekteki listenin ait olduğu kullanıcı; null = henüz yüklenmedi.
  const [owner, setOwner] = useState<string | null>(null);
  // updateReminder içinde güncel state'e erişmek için ref
  const remindersRef = useRef<Reminder[]>([]);
  useEffect(() => { remindersRef.current = reminders; }, [reminders]);

  // Kullanıcı değişince önceki kullanıcının listesini ve bildirimlerini bırak,
  // yenisini yükle.
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    loadUserList<Reminder>("reminders", storageUserId)
      .catch(() => [] as Reminder[])
      .then((loaded) => {
        if (cancelled) return;
        // Yükleme sürerken eklenen hatırlatıcılar korunur.
        setReminders((added) => {
          const known = new Set(loaded.map((r) => r.id));
          return [...loaded, ...added.filter((r) => !known.has(r.id))];
        });
        setOwner(storageUserId);
        rescheduleFuture(loaded);
      });
    return () => {
      cancelled = true;
      remindersRef.current.forEach((r) => onReminderRemoved(r.id).catch(() => {}));
      setOwner(null);
      setReminders([]);
    };
  }, [ready, storageUserId]);

  // State değişince kaydet (yalnızca o kullanıcının listesi yüklendikten sonra)
  useEffect(() => {
    if (owner === null) return;
    AsyncStorage.setItem(remindersKey(owner), JSON.stringify(reminders)).catch(() => {});
  }, [reminders, owner]);

  const addReminder = useCallback(
    async (r: Omit<Reminder, "id">): Promise<Reminder> => {
      const newReminder: Reminder = { ...r, id: uid() };
      setReminders((prev) => [...prev, newReminder]);
      onReminderAdded(newReminder).catch(() => {});
      return newReminder;
    },
    []
  );

  const removeReminder = useCallback(async (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
    onReminderRemoved(id).catch(() => {});
  }, []);

  const updateReminder = useCallback(
    async (id: string, updates: Partial<Reminder>) => {
      const existing = remindersRef.current.find((r) => r.id === id);
      const updated: Reminder | null = existing ? { ...existing, ...updates } : null;
      setReminders((prev) =>
        prev.map((r) => (r.id === id ? { ...r, ...updates } : r))
      );
      // Eski zamanlamayı iptal et, güncel haliyle yeniden planla
      await onReminderRemoved(id).catch(() => {});
      if (updated) onReminderAdded(updated).catch(() => {});
    },
    []
  );

  // Buluttan geri yükleme: tüm listeyi değiştir, kaydet ve gelecekteki
  // hatırlatıcıları yeniden zamanla.
  const replaceAllReminders = useCallback((list: Reminder[]) => {
    // Listeden düşenlerin bildirimi çalmaya devam etmesin.
    const kept = new Set(list.map((r) => r.id));
    remindersRef.current
      .filter((r) => !kept.has(r.id))
      .forEach((r) => onReminderRemoved(r.id).catch(() => {}));
    setReminders(list);
    rescheduleFuture(list);
  }, []);

  const getRemindersForDate = useCallback(
    (date: string) => reminders.filter((r) => r.date === date),
    [reminders]
  );

  const getMarkedDates = useCallback((): Record<
    string,
    { dots: { key: string; color: string }[] }
  > => {
    const marks: Record<string, { dots: { key: string; color: string }[] }> = {};
    reminders.forEach((r) => {
      if (!marks[r.date]) marks[r.date] = { dots: [] };
      marks[r.date].dots.push({ key: r.id, color: r.color });
    });
    return marks;
  }, [reminders]);

  const contextValue = useMemo(
    () => ({
      reminders,
      addReminder,
      removeReminder,
      updateReminder,
      replaceAllReminders,
      getRemindersForDate,
      getMarkedDates,
    }),
    [
      reminders,
      addReminder,
      removeReminder,
      updateReminder,
      replaceAllReminders,
      getRemindersForDate,
      getMarkedDates,
    ],
  );

  return (
    <RemindersContext.Provider value={contextValue}>
      {children}
    </RemindersContext.Provider>
  );
};

export const useReminders = () => useContext(RemindersContext);
