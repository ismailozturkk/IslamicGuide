/**
 * CloudSyncService
 * ────────────────
 * Cihazda (AsyncStorage) tutulan kullanıcı verilerini Supabase'e yedekler ve
 * buluttan geri yükler: favoriler, namaz takibi, notlar, hatırlatıcılar,
 * tesbih ve ElifBa ilerlemesi.
 *
 * Güvenlik kuralları
 *  1. Önce yaz, sonra sil. Yeni satırlar buluta yazılmadan hiçbir satır silinmez;
 *     bağlantı ortada koparsa buluttaki eski yedek yerinde kalır.
 *  2. Buluttan satır SİLMEK için bu cihazın o alanı daha önce tamamen görmüş
 *     (yedeklemiş ya da geri yüklemiş) olması gerekir. Yeni kurulan bir cihaz
 *     yanlışlıkla eski yedeği boşaltamaz.
 *  3. Yerel veri yalnızca "hiç kaydedilmemişse" buluttan otomatik doldurulur.
 *     Kullanıcı son notunu sildiyse not geri gelmez.
 *  4. Hata yutulmaz: hangi alanların yedeklenemediği çağırana döner.
 *
 * Tablolar: database/cloud_sync_schema.sql
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "@/database/supabase";

// ─── AsyncStorage anahtarları (uygulamadaki kullanımla birebir aynı) ──────────
export const favoritesKey = (uid: string) => `favorites_${uid}`;
export const worshipKey = (uid: string) => `worship_history_${uid}`;
export const notesKey = (uid: string) => `@islamic_guide_notes_${uid}`;
export const remindersKey = (uid: string) => `@reminders_${uid}`;
const TESBIH_KEY = "tesbih_total_history";
const ELIFBA_LEARNED = "elifba_learned_letters";
const ELIFBA_LESSONS = "elifba_completed_lessons";
const ELIFBA_HIGHSCORE = "elifba_quiz_highscore";

/** Supabase tek istekte en çok 1000 satır döndürür; daha fazlası sayfalanır. */
const PAGE_SIZE = 1000;
const WRITE_CHUNK = 500;

const isRealUser = (uid?: string | null): uid is string =>
  !!uid && uid !== "anonymous";

type WorshipMap = Record<string, number[]>;

export type CategoryKey =
  | "favorites"
  | "hadith"
  | "worship"
  | "notes"
  | "reminders"
  | "tesbih"
  | "elifba";

export interface SyncCategory {
  key: CategoryKey;
  label: string;
}

const CATEGORY_LABELS: Record<CategoryKey, string> = {
  favorites: "Favoriler",
  hadith: "Hadisler",
  worship: "Namaz Takibi",
  notes: "Notlar",
  reminders: "Hatırlatıcılar",
  tesbih: "Tesbih",
  elifba: "ElifBa",
};
const ALL_CATEGORIES = Object.keys(CATEGORY_LABELS) as CategoryKey[];
const toCategory = (key: CategoryKey): SyncCategory => ({
  key,
  label: CATEGORY_LABELS[key],
});

// ════════════════════════════════════════════════════════════════════════════
// Yardımcılar
// ════════════════════════════════════════════════════════════════════════════

async function readJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? ((JSON.parse(raw) as T) ?? fallback) : fallback;
  } catch {
    return fallback;
  }
}

/** Anahtar sırasından bağımsız, içerik tabanlı kararlı serileştirme. */
function stableStringify(v: any): string {
  if (v === null || typeof v !== "object") return JSON.stringify(v) ?? "null";
  if (Array.isArray(v)) return "[" + v.map(stableStringify).join(",") + "]";
  const keys = Object.keys(v).sort();
  return (
    "{" +
    keys.map((k) => JSON.stringify(k) + ":" + stableStringify(v[k])).join(",") +
    "}"
  );
}

function hash(v: any): string {
  const s = stableStringify(v);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return String(h >>> 0);
}

const favoriteId = (f: any) => `${f?.item_type}:${String(f?.item_id)}`;
const byId = (a: any, b: any) => String(a?.id).localeCompare(String(b?.id));

/**
 * Karşılaştırma için sadeleştirilmiş içerik. Buluttan gelen satır sırası ve
 * sunucunun eklediği alanlar (id, created_at) "değişiklik" sayılmamalıdır.
 */
function normalize(key: CategoryKey, data: any): any {
  switch (key) {
    case "favorites":
    case "hadith":
      return Array.from(new Set((data as any[]).map(favoriteId))).sort();
    case "worship":
      return Object.fromEntries(
        Object.entries(data as WorshipMap)
          .filter(([, prayers]) => prayers?.length > 0)
          .map(([date, prayers]) => [date, [...prayers].sort()]),
      );
    case "notes":
    case "reminders":
      return [...(data as any[])].sort(byId);
    default:
      return data;
  }
}
const signature = (key: CategoryKey, data: any) => hash(normalize(key, data));

function isEmpty(key: CategoryKey, data: any): boolean {
  if (key === "elifba")
    return !data.learned.length && !data.lessons.length && !data.highscore;
  return Array.isArray(data)
    ? data.length === 0
    : Object.keys(data ?? {}).length === 0;
}

// ─── Cihaz başına eşitleme durumu ─────────────────────────────────────────────
// sig  : son başarılı yedek/geri yükleme anındaki içeriğin imzası
// base : bu cihaz buluttaki verinin tamamını gördü mü ("1"/"0")
const sigKey = (uid: string, key: CategoryKey) => `@sync_sig_${uid}_${key}`;
const baseKey = (uid: string, key: CategoryKey) => `@sync_base_${uid}_${key}`;

async function hasBase(uid: string, key: CategoryKey): Promise<boolean> {
  const base = await AsyncStorage.getItem(baseKey(uid, key));
  if (base !== null) return base === "1";
  // Önceki sürümde yedek alınmışsa yerel ile bulut o anda birebir aynıydı.
  return (await AsyncStorage.getItem(sigKey(uid, key))) !== null;
}

async function markSynced(
  uid: string,
  key: CategoryKey,
  data: any,
  base = true,
): Promise<void> {
  await AsyncStorage.setItem(baseKey(uid, key), base ? "1" : "0");
  await AsyncStorage.setItem(sigKey(uid, key), signature(key, data));
}

// ─── Yerel okuma ──────────────────────────────────────────────────────────────
async function readLocal(uid: string, key: CategoryKey): Promise<any> {
  switch (key) {
    case "favorites":
    case "hadith": {
      const favs = await readJSON<any[]>(favoritesKey(uid), []);
      return favs.filter((f) => (f?.item_type === "hadith") === (key === "hadith"));
    }
    case "worship":
      return readJSON<WorshipMap>(worshipKey(uid), {});
    case "notes":
      return (await readJSON<any[]>(notesKey(uid), [])).filter((n) => n?.id);
    case "reminders":
      return (await readJSON<any[]>(remindersKey(uid), [])).filter((r) => r?.id);
    case "tesbih":
      return readJSON<Record<string, any>>(TESBIH_KEY, {});
    case "elifba":
      return {
        learned: await readJSON<any[]>(ELIFBA_LEARNED, []),
        lessons: await readJSON<any[]>(ELIFBA_LESSONS, []),
        highscore: Number(await AsyncStorage.getItem(ELIFBA_HIGHSCORE)) || 0,
      };
  }
}

/** Son yedekten bu yana değişen alanlar (profil ekranındaki çipler). */
export async function computeChangedCategories(
  userId: string,
): Promise<SyncCategory[]> {
  if (!isRealUser(userId)) return [];
  const changed: SyncCategory[] = [];
  for (const key of ALL_CATEGORIES) {
    const data = await readLocal(userId, key);
    const stored = await AsyncStorage.getItem(sigKey(userId, key));
    // Hiç yedeklenmemiş boş alanın yedeklenecek bir şeyi yok; ama daha önce
    // yedeklenmiş alan boşaltıldıysa bu da bir değişikliktir.
    if (stored === null && isEmpty(key, data)) continue;
    if (stored !== signature(key, data)) changed.push(toCategory(key));
  }
  return changed;
}

// ════════════════════════════════════════════════════════════════════════════
// BULUT ERİŞİMİ — hata durumunda exception fırlatır
// ════════════════════════════════════════════════════════════════════════════

async function selectAll(
  table: string,
  columns: string,
  userId: string,
  orderBy: string,
  ascending = true,
): Promise<any[]> {
  const rows: any[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .eq("user_id", userId)
      .order(orderBy, { ascending })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}

async function deleteWhereIn(
  table: string,
  userId: string,
  column: string,
  values: any[],
): Promise<void> {
  // Değerler URL'e yazıldığı için parça parça gönderilir.
  for (let i = 0; i < values.length; i += 100) {
    const { error } = await supabase
      .from(table)
      .delete()
      .eq("user_id", userId)
      .in(column, values.slice(i, i + 100));
    if (error) throw error;
  }
}

/**
 * Satırları yazar, ardından yerelde artık olmayanları siler.
 * @returns Buluttaki verinin tamamı yerelde de var mı.
 */
async function replaceRows(
  table: string,
  idColumn: "id" | "date",
  userId: string,
  rows: Record<string, any>[],
  allowDelete: boolean,
): Promise<boolean> {
  for (let i = 0; i < rows.length; i += WRITE_CHUNK) {
    const { error } = await supabase
      .from(table)
      .upsert(rows.slice(i, i + WRITE_CHUNK), {
        onConflict: `user_id,${idColumn}`,
      });
    if (error) throw error;
  }
  const keep = new Set(rows.map((r) => r[idColumn]));
  const stale = (await selectAll(table, idColumn, userId, idColumn))
    .map((r) => r[idColumn])
    .filter((id) => !keep.has(id));
  if (!stale.length) return true;
  if (!allowDelete) return false;
  await deleteWhereIn(table, userId, idColumn, stale);
  return true;
}

/** Favoriler tablosunda istemci kimliği yok; tür+öğe kimliğiyle fark alınır. */
async function replaceFavorites(
  userId: string,
  key: "favorites" | "hadith",
  items: any[],
  allowDelete: boolean,
): Promise<boolean> {
  const cloud = (
    await selectAll("favorites", "id, item_type, item_id", userId, "id")
  ).filter((f) => (f.item_type === "hadith") === (key === "hadith"));

  const local = new Map(items.map((f) => [favoriteId(f), f]));
  const inCloud = new Set(cloud.map(favoriteId));
  const missing = [...local.entries()]
    .filter(([id]) => !inCloud.has(id))
    .map(([, f]) => ({
      user_id: userId,
      item_type: f.item_type,
      item_id: String(f.item_id),
      content: f.content,
    }));
  for (let i = 0; i < missing.length; i += WRITE_CHUNK) {
    const { error } = await supabase
      .from("favorites")
      .insert(missing.slice(i, i + WRITE_CHUNK));
    if (error) throw error;
  }

  const stale = cloud.filter((f) => !local.has(favoriteId(f)));
  if (!stale.length) return true;
  if (!allowDelete) return false;
  await deleteWhereIn("favorites", userId, "id", stale.map((f) => f.id));
  return true;
}

async function fetchProgress(
  userId: string,
): Promise<{ tesbih?: any; elifba?: any } | null> {
  const { data, error } = await supabase
    .from("user_progress")
    .select("tesbih, elifba")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

const toElifba = (el: any) => ({
  learned: Array.isArray(el?.learned) ? el.learned : [],
  lessons: Array.isArray(el?.lessons) ? el.lessons : [],
  highscore: Number(el?.highscore) || 0,
});

async function writeProgress(
  userId: string,
  key: "tesbih" | "elifba",
  data: any,
  allowReplace: boolean,
): Promise<void> {
  let value = data;
  if (!allowReplace) {
    // Bu cihaz buluttaki ilerlemeyi hiç görmedi: üzerine yazma, birleştir.
    const cloud = (await fetchProgress(userId))?.[key];
    if (key === "tesbih") value = { ...(cloud ?? {}), ...data };
    else {
      const c = toElifba(cloud);
      value = {
        learned: Array.from(new Set([...c.learned, ...data.learned])),
        lessons: Array.from(new Set([...c.lessons, ...data.lessons])),
        highscore: Math.max(c.highscore, data.highscore),
      };
    }
  }
  const { error } = await supabase.from("user_progress").upsert({
    user_id: userId,
    [key]: value,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

async function fetchCloud(userId: string, key: CategoryKey): Promise<any> {
  switch (key) {
    case "favorites":
    case "hadith":
      return (
        await selectAll("favorites", "*", userId, "created_at", false)
      ).filter((f) => (f.item_type === "hadith") === (key === "hadith"));
    case "worship": {
      const map: WorshipMap = {};
      const rows = await selectAll("worship_history", "date, prayers", userId, "date");
      rows.forEach((r) => {
        map[r.date] = Array.isArray(r.prayers) ? r.prayers : [];
      });
      return map;
    }
    case "notes":
    case "reminders":
      return (await selectAll(key, "id, data", userId, "id")).map((r) => r.data);
    case "tesbih":
      return (await fetchProgress(userId))?.tesbih ?? {};
    case "elifba":
      return toElifba((await fetchProgress(userId))?.elifba);
  }
}

// ════════════════════════════════════════════════════════════════════════════
// YEDEKLEME (yerel → bulut)
// ════════════════════════════════════════════════════════════════════════════

async function backupCategory(uid: string, key: CategoryKey): Promise<void> {
  const data = await readLocal(uid, key);
  const base = await hasBase(uid, key);
  if (!base && isEmpty(key, data)) return; // Yedeklenecek bir şey yok.

  let complete = true;
  if (key === "favorites" || key === "hadith") {
    complete = await replaceFavorites(uid, key, data, base);
  } else if (key === "worship") {
    const rows = Object.entries(data as WorshipMap).map(([date, prayers]) => ({
      user_id: uid,
      date,
      prayers,
    }));
    complete = await replaceRows("worship_history", "date", uid, rows, base);
  } else if (key === "notes" || key === "reminders") {
    const rows = (data as any[]).map((n) => ({
      id: String(n.id),
      user_id: uid,
      data: n,
    }));
    complete = await replaceRows(key, "id", uid, rows, base);
  } else {
    await writeProgress(uid, key, data, base);
    complete = base;
  }
  // İmza, yedeklenen anlık görüntüden alınır: yedekleme sürerken yapılan
  // değişiklikler "yedeklendi" sayılmaz.
  await markSynced(uid, key, data, complete);
}

export interface BackupResult {
  ok: boolean;
  /** Yedeklenemeyen alanlar. */
  failed: SyncCategory[];
}

/** Yerel kullanıcı verisini buluta yedekler. */
export async function backupUserData(
  userId: string,
  categories: CategoryKey[] = ALL_CATEGORIES,
): Promise<BackupResult> {
  if (!isRealUser(userId)) return { ok: false, failed: [] };
  const failed: SyncCategory[] = [];
  await Promise.all(
    categories.map((key) =>
      backupCategory(userId, key).catch((e) => {
        if (__DEV__) console.log(`[CloudSync] ${key} yedeklenemedi:`, e);
        failed.push(toCategory(key));
      }),
    ),
  );
  return { ok: failed.length === 0, failed };
}

// ════════════════════════════════════════════════════════════════════════════
// GERİ YÜKLEME (bulut → yerel)
// ════════════════════════════════════════════════════════════════════════════

async function writeLocal(
  uid: string,
  key: CategoryKey,
  data: any,
): Promise<void> {
  const save = (storageKey: string, value: any) =>
    AsyncStorage.setItem(storageKey, JSON.stringify(value));
  switch (key) {
    case "favorites":
    case "hadith": {
      // İki alan aynı depoda durur; diğerini koruyarak yaz.
      const other = await readLocal(uid, key === "hadith" ? "favorites" : "hadith");
      return save(favoritesKey(uid), [...data, ...other]);
    }
    case "worship":
      return save(worshipKey(uid), data);
    case "notes":
      return save(notesKey(uid), data);
    case "reminders":
      return save(remindersKey(uid), data);
    case "tesbih":
      return save(TESBIH_KEY, data);
    case "elifba":
      await save(ELIFBA_LEARNED, data.learned);
      await save(ELIFBA_LESSONS, data.lessons);
      return AsyncStorage.setItem(ELIFBA_HIGHSCORE, String(data.highscore));
  }
}

// Aynı alanı iki ekran birden isterse (Profil kartı + Notlar) tek istek yapılır.
const pendingRestores = new Map<string, Promise<boolean>>();

/**
 * Yeni cihaz / yeniden kurulum: alan bu cihazda HİÇ kullanılmadıysa buluttaki
 * hâlini yerel depoya yazar. Ağ hatasında bir şey değişmez, sonraki açılışta
 * yeniden denenir.
 * @returns Yerel depoya veri yazıldı mı (çağıran depoyu yeniden okumalı).
 */
export function restoreIfNeverSynced(
  userId: string,
  key: CategoryKey,
): Promise<boolean> {
  if (!isRealUser(userId)) return Promise.resolve(false);
  const id = `${userId}:${key}`;
  const running = pendingRestores.get(id);
  if (running) return running;

  const task = (async () => {
    try {
      if (await hasBase(userId, key)) return false;
      if (!isEmpty(key, await readLocal(userId, key))) return false;
      const cloud = await fetchCloud(userId, key);
      // İndirme sürerken kullanıcı veri girdiyse üzerine yazma.
      if (!isEmpty(key, await readLocal(userId, key))) return false;
      const found = !isEmpty(key, cloud);
      // Sıra önemli: veri yerele yazılmadan "eşitlendi" işareti konursa ve
      // uygulama kapanırsa, sonraki yedek buluttaki veriyi silerdi.
      if (found) await writeLocal(userId, key, cloud);
      await markSynced(userId, key, cloud);
      return found;
    } catch (e) {
      if (__DEV__) console.log(`[CloudSync] ${key} geri yüklenemedi:`, e);
      return false;
    } finally {
      pendingRestores.delete(id);
    }
  })();
  pendingRestores.set(id, task);
  return task;
}

/** Tesbih + ElifBa ilerlemesini giriş anında (yerel boşsa) geri yükler. */
export async function restoreProgressIfEmpty(userId: string): Promise<void> {
  await restoreIfNeverSynced(userId, "tesbih");
  await restoreIfNeverSynced(userId, "elifba");
}

export interface RestoreResult {
  /** Buluttan gerçekten geri yüklenen (yereldekinden farklı) alanlar */
  restored: SyncCategory[];
  /** Bağlantı/sunucu hatası nedeniyle okunamayan alanlar */
  failed: SyncCategory[];
  /** Canlı context'leri anında tazelemek için döndürülen veriler */
  favorites: any[] | null;
  worship: WorshipMap | null;
  reminders: any[] | null;
}

/**
 * Profil → "Buluttan Geri Yükle". Bir alan yalnızca bulutta DOLU ve yereldekinden
 * FARKLI ise üzerine yazılır; bulut boşsa yerel veriye dokunulmaz.
 */
export async function forceRestoreUserData(
  userId: string,
): Promise<RestoreResult> {
  const result: RestoreResult = {
    restored: [],
    failed: [],
    favorites: null,
    worship: null,
    reminders: null,
  };
  if (!isRealUser(userId)) return result;

  for (const key of ALL_CATEGORIES) {
    try {
      const cloud = await fetchCloud(userId, key);
      if (isEmpty(key, cloud)) continue;
      const local = await readLocal(userId, key);
      if (signature(key, cloud) !== signature(key, local)) {
        await writeLocal(userId, key, cloud);
        if (key === "favorites" || key === "hadith") {
          result.favorites = await readJSON<any[]>(favoritesKey(userId), []);
        } else if (key === "worship") {
          result.worship = cloud;
        } else if (key === "reminders") {
          result.reminders = cloud;
        }
        result.restored.push(toCategory(key));
      }
      await markSynced(userId, key, cloud);
    } catch (e) {
      if (__DEV__) console.log(`[CloudSync] ${key} geri yüklenemedi:`, e);
      result.failed.push(toCategory(key));
    }
  }
  return result;
}

/**
 * Not/hatırlatıcı listesini yükler.
 *
 * Önceki sürümde çevrimdışıyken kullanıcı kimliği okunamadığından kayıtlar
 * "anonymous" anahtarına yazılıyor ve ekrandan kayboluyordu. Uygulama girişsiz
 * kullanılamadığı için oradaki kayıtlar kullanıcıya aittir; bir kez taşınır.
 */
export async function loadUserList<T extends { id: string }>(
  category: "notes" | "reminders",
  userId: string,
): Promise<T[]> {
  const keyFor = category === "notes" ? notesKey : remindersKey;
  const key = keyFor(userId);
  let list = await readJSON<T[]>(key, []);
  if (!isRealUser(userId)) return list;

  if (await restoreIfNeverSynced(userId, category)) {
    list = await readJSON<T[]>(key, []);
  }

  const strayKey = keyFor("anonymous");
  const stray = await readJSON<T[]>(strayKey, []);
  if (stray.length > 0) {
    const known = new Set(list.map((item) => item.id));
    list = [...list, ...stray.filter((item) => item?.id && !known.has(item.id))];
    await AsyncStorage.setItem(key, JSON.stringify(list));
    await AsyncStorage.removeItem(strayKey);
  }
  return list;
}
