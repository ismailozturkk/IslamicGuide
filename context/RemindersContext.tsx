/**
 * RemindersContext
 * ─────────────────
 * Hatırlatıcı verilerini AsyncStorage'da userId ile depolar.
 * IslamicCalendar ve NotesScreen bu context'i kullanarak ortak veriyi okur/yazar.
 */

import { supabase } from "@/database/supabase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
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
  getRemindersForDate: (date: string) => Reminder[];
  getMarkedDates: () => Record<string, { dots: { key: string; color: string }[] }>;
}

// ─── Context ──────────────────────────────────────────────────────────────────
const RemindersContext = createContext<RemindersContextType>({
  reminders: [],
  addReminder: async () => ({ id: "", title: "", date: "", color: "", type: "event" }),
  removeReminder: async () => {},
  updateReminder: async () => {},
  getRemindersForDate: () => [],
  getMarkedDates: () => ({}),
});

const BASE_KEY = "@reminders";

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

async function getUserId(): Promise<string> {
  try {
    const { data } = await supabase.auth.getUser();
    return data.user?.id || "anonymous";
  } catch {
    return "anonymous";
  }
}

// ─── Provider ─────────────────────────────────────────────────────────────────
export const RemindersProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [storageKey, setStorageKey] = useState(BASE_KEY + "_anonymous");

  // userId gelince key'i güncelle ve verileri yükle
  useEffect(() => {
    const init = async () => {
      const userId = await getUserId();
      const key = `${BASE_KEY}_${userId}`;
      setStorageKey(key);

      try {
        const raw = await AsyncStorage.getItem(key);
        if (raw) setReminders(JSON.parse(raw));
      } catch {}
    };
    init();

    // Auth değişimi izle
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_e, session) => {
        const uid2 = session?.user?.id || "anonymous";
        const key = `${BASE_KEY}_${uid2}`;
        setStorageKey(key);
        try {
          const raw = await AsyncStorage.getItem(key);
          setReminders(raw ? JSON.parse(raw) : []);
        } catch {
          setReminders([]);
        }
      }
    );
    return () => subscription.unsubscribe();
  }, []);

  // State değişince kaydet
  useEffect(() => {
    AsyncStorage.setItem(storageKey, JSON.stringify(reminders)).catch(() => {});
  }, [reminders, storageKey]);

  const addReminder = useCallback(
    async (r: Omit<Reminder, "id">): Promise<Reminder> => {
      const newReminder: Reminder = { ...r, id: uid() };
      setReminders((prev) => [...prev, newReminder]);
      return newReminder;
    },
    []
  );

  const removeReminder = useCallback(async (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const updateReminder = useCallback(
    async (id: string, updates: Partial<Reminder>) => {
      setReminders((prev) =>
        prev.map((r) => (r.id === id ? { ...r, ...updates } : r))
      );
    },
    []
  );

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

  return (
    <RemindersContext.Provider
      value={{
        reminders,
        addReminder,
        removeReminder,
        updateReminder,
        getRemindersForDate,
        getMarkedDates,
      }}
    >
      {children}
    </RemindersContext.Provider>
  );
};

export const useReminders = () => useContext(RemindersContext);
