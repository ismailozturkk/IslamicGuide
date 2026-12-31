import { Platform } from "react-native";

declare const require: (moduleName: string) => unknown;

/**
 * Notifee artık yalnızca bildirim KANALLARINI oluşturmak için kullanılır.
 * Kalıcı namaz bildirimi ve ezan uyarıları tamamen native (Kotlin) tarafta,
 * hatırlatıcılar expo-notifications ile gösterilir.
 */
type NotifeeApi = {
  createChannelGroup: (params: Record<string, unknown>) => Promise<unknown>;
  createChannel: (params: Record<string, unknown>) => Promise<unknown>;
  onForegroundEvent: (
    listener: (event: {
      type: unknown;
      detail: {
        pressAction?: { id?: string };
        notification?: { data?: Record<string, unknown> };
      };
    }) => void,
  ) => () => void;
  onBackgroundEvent: (
    listener: (event: { type: unknown; detail: unknown }) => Promise<void>,
  ) => void;
};

type NotifeePackage = Partial<NotifeeApi> & {
  default?: NotifeeApi;
  AndroidImportance?: Record<string, unknown>;
  EventType?: Record<string, unknown>;
};

type LoadedNotifee = {
  api: NotifeeApi;
  AndroidImportance: Record<string, unknown>;
  EventType: Record<string, unknown>;
};

let cachedNotifee: LoadedNotifee | null | undefined;

function getNotifee(): LoadedNotifee | null {
  if (cachedNotifee !== undefined) return cachedNotifee;

  try {
    const loaded = require("@notifee/react-native") as NotifeePackage;
    const api = loaded.default ?? (loaded as NotifeeApi);

    if (
      typeof api.createChannel !== "function" ||
      typeof api.onForegroundEvent !== "function"
    ) {
      cachedNotifee = null;
      return cachedNotifee;
    }

    cachedNotifee = {
      api,
      AndroidImportance: loaded.AndroidImportance ?? {},
      EventType: loaded.EventType ?? {},
    };
  } catch {
    cachedNotifee = null;
  }

  return cachedNotifee;
}

// ─── Channel IDs ──────────────────────────────────────────────────────────────
// Native PrayerAlertNotificationManager aynı "prayer_alert" kanalını kullanır;
// kalıcı bildirimin kanalı ("prayer_persistent_native") native'de oluşturulur.
export const CHANNEL_PRAYER_ALERT = "prayer_alert";
export const CHANNEL_REMINDER = "reminder_channel";

export type NotifeePressHandler = (
  actionId: string,
  data: Record<string, unknown>,
) => void;

// ─── Kanallar ─────────────────────────────────────────────────────────────────
export async function createNotifeeChannels(): Promise<void> {
  if (Platform.OS !== "android") return;
  const loaded = getNotifee();
  if (!loaded) return;
  const { api: notifee, AndroidImportance } = loaded;

  await notifee.createChannelGroup({ id: "prayer_group", name: "Namaz" });

  await notifee.createChannel({
    id: CHANNEL_PRAYER_ALERT,
    name: "Namaz Vakti Uyarısı",
    groupId: "prayer_group",
    importance: AndroidImportance.HIGH,
    sound: "default",
    badge: true,
  });

  await notifee.createChannel({
    id: CHANNEL_REMINDER,
    name: "Hatırlatıcılar",
    importance: AndroidImportance.DEFAULT,
    sound: "default",
    badge: true,
  });
}

// ─── Bildirim Etkileşimleri ──────────────────────────────────────────────────
export function addNotifeePressListener(
  handler: NotifeePressHandler,
): () => void {
  if (Platform.OS !== "android") return () => {};
  const loaded = getNotifee();
  if (!loaded) return () => {};
  const { api: notifee, EventType } = loaded;

  return notifee.onForegroundEvent(({ type, detail }) => {
    if (type !== EventType.PRESS && type !== EventType.ACTION_PRESS) return;

    const actionId = detail.pressAction?.id ?? "default";
    const data = (detail.notification?.data ?? {}) as Record<string, unknown>;
    handler(actionId, data);
  });
}

// Notifee, arka plan olay işleyicisi kayıtlı değilse uyarı basar.
if (Platform.OS === "android") {
  getNotifee()?.api.onBackgroundEvent(async () => {});
}
