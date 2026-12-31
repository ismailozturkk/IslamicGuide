import * as Calendar from "expo-calendar";
import { Platform } from "react-native";

const APP_CALENDAR_TITLE = "Islamic Guide";
const DEFAULT_EVENT_TIME = "09:00";

type CalendarEventInput = {
  id?: string;
  title: string;
  date: string;
  time?: string;
  durationMinutes?: number;
  allDay?: boolean;
  notes?: string;
  color?: string;
};

export type CalendarAddResult = {
  success: boolean;
  eventIds: string[];
  skipped: number;
  error?: string;
};

async function requestCalendarPermission(): Promise<boolean> {
  const { status } = await Calendar.requestCalendarPermissionsAsync();
  return status === "granted";
}

async function getOrCreateCalendar(): Promise<string | null> {
  try {
    const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
    const existing = calendars.find(
      (calendar) =>
        calendar.title === APP_CALENDAR_TITLE && calendar.allowsModifications,
    );
    if (existing) return existing.id;

    const writable = calendars.find((calendar) => calendar.allowsModifications);
    if (writable && Platform.OS === "android") return writable.id;

    if (Platform.OS === "ios") {
      const defaultCalendar = await Calendar.getDefaultCalendarAsync();
      return Calendar.createCalendarAsync({
        title: APP_CALENDAR_TITLE,
        color: "#6366F1",
        entityType: Calendar.EntityTypes.EVENT,
        sourceId: defaultCalendar.source?.id,
        source: defaultCalendar.source,
        name: "IslamicGuide",
        ownerAccount: "personal",
        accessLevel: Calendar.CalendarAccessLevel.OWNER,
      });
    }

    return Calendar.createCalendarAsync({
      title: APP_CALENDAR_TITLE,
      color: "#6366F1",
      name: "IslamicGuide",
      ownerAccount: APP_CALENDAR_TITLE,
      accessLevel: Calendar.CalendarAccessLevel.OWNER,
      source: {
        name: APP_CALENDAR_TITLE,
        type: Calendar.SourceType.LOCAL,
        isLocalAccount: true,
      },
    });
  } catch (error) {
    if (__DEV__) console.log("Takvim oluşturulamadı:", error);
    return null;
  }
}

function parseLocalDate(date: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function normalizeTitle(title?: string): string {
  return (title ?? "").trim().toLocaleLowerCase("tr-TR");
}

function getDayDistance(first: Date, second: Date): number {
  const firstDate = parseLocalDate(toLocalDateKey(first));
  const secondDate = parseLocalDate(toLocalDateKey(second));
  return Math.abs(
    Math.round((firstDate.getTime() - secondDate.getTime()) / 86_400_000),
  );
}

function getDateSearchRange(date: string) {
  const searchStart = parseLocalDate(date);
  searchStart.setDate(searchStart.getDate() - 1);
  const searchEnd = parseLocalDate(date);
  searchEnd.setDate(searchEnd.getDate() + 2);
  return { searchStart, searchEnd };
}

function buildEventDates(input: CalendarEventInput) {
  const [hour, minute] = (input.time ?? DEFAULT_EVENT_TIME).split(":").map(Number);
  const startDate = parseLocalDate(input.date);
  startDate.setHours(hour, minute, 0, 0);
  const endDate = new Date(
    startDate.getTime() + (input.durationMinutes ?? (input.allDay ? 30 : 60)) * 60 * 1000,
  );
  return { startDate, endDate };
}

async function hasExistingEvent(
  calendarIds: string[],
  input: CalendarEventInput,
): Promise<boolean> {
  if (!input.id || calendarIds.length === 0) return false;

  const { searchStart, searchEnd } = getDateSearchRange(input.date);
  const events = await Calendar.getEventsAsync(calendarIds, searchStart, searchEnd);
  const marker = `IslamicGuide:${input.id}`;
  const inputTitle = normalizeTitle(input.title);
  const isReminder = input.id.startsWith("reminder-");
  const targetDate = parseLocalDate(input.date);

  return events.some((event) => {
    if (event.notes?.includes(marker)) return true;
    if (normalizeTitle(event.title) !== inputTitle) return false;

    const eventDate = toLocalDateKey(new Date(event.startDate));

    if (isReminder) {
      return eventDate === input.date;
    }

    return getDayDistance(new Date(event.startDate), targetDate) <= 1;
  });
}

export async function createPhoneCalendarEvent(
  input: CalendarEventInput,
): Promise<string | undefined> {
  const result = await createPhoneCalendarEvents([input]);
  return result.eventIds[0];
}

export async function createPhoneCalendarEvents(
  inputs: CalendarEventInput[],
): Promise<CalendarAddResult> {
  try {
    const granted = await requestCalendarPermission();
    if (!granted) {
      return {
        success: false,
        eventIds: [],
        skipped: 0,
        error: "Telefon takvimine eklemek için takvim izni gerekiyor.",
      };
    }

    const calendarId = await getOrCreateCalendar();
    if (!calendarId) {
      return {
        success: false,
        eventIds: [],
        skipped: 0,
        error: "Yazılabilir telefon takvimi bulunamadı.",
      };
    }

    const eventIds: string[] = [];
    let skipped = 0;
    const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
    const calendarIds = calendars.map((calendar) => calendar.id);

    for (const input of inputs) {
      if (await hasExistingEvent(calendarIds, input)) {
        skipped += 1;
        continue;
      }

      const { startDate, endDate } = buildEventDates(input);
      const marker = input.id ? `\n\nIslamicGuide:${input.id}` : "";
      const eventId = await Calendar.createEventAsync(calendarId, {
        title: input.title,
        startDate,
        endDate,
        allDay: false,
        notes: `${input.notes ?? "Islamic Guide'dan eklendi"}${marker}`,
        alarms: [{ relativeOffset: -30 }],
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      eventIds.push(eventId);
    }

    return { success: true, eventIds, skipped };
  } catch (error) {
    if (__DEV__) console.log("Takvim ekleme hatası:", error);
    return {
      success: false,
      eventIds: [],
      skipped: 0,
      error: "Etkinlikler telefon takvimine eklenemedi.",
    };
  }
}
