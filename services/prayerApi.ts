/**
 * prayerApi
 * ─────────
 * Namaz vakti / konum / kıble için saf (React'tan bağımsız) API yardımcıları.
 * Hem WorshipContext hem de arka plan görevi (BackgroundTaskManager) buradan
 * import eder; böylece arka plan görevi bir React context modülüne bağlı kalmaz.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Config } from "@/constants/config";
import { toDateKey } from "@/utils/dateKey";

export async function fetchPrayerTimes(lat: number, lng: number, method = 13) {
  // Tarih açıkça verilir: tarihsiz istek "bugün"ü sunucunun saatine göre seçer
  // ve gece yarısı civarında yanlış günü döndürebilir.
  const [year, month, day] = toDateKey().split("-");
  const url = `https://api.aladhan.com/v1/timings/${day}-${month}-${year}?latitude=${lat}&longitude=${lng}&method=${method}`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Namaz vakitleri alınamadı (${resp.status})`);
  const data = await resp.json();
  if (!data?.data?.timings) throw new Error("Namaz vakitleri alınamadı");
  return data.data;
}

export interface PrayerCalendarDay {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
  readable: string;
  hijri: string;
}

export type PrayerCalendar = Record<string, PrayerCalendarDay>;

function normalizeApiTime(value: unknown): string | null {
  const match = String(value ?? "").match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function apiDateToIso(value: unknown): string | null {
  const match = String(value ?? "").match(/^(\d{2})-(\d{2})-(\d{4})$/);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : null;
}

/**
 * Bu ay ve sonraki 2 ayın vakitlerini cihazda çevrimdışı kullanılmak üzere getirir.
 * 3 ay çekilir ki uygulama hiç açılmasa bile her zaman en az ~1 ay ileriye tampon
 * kalsın (ay sonunda 2 aylık pencere ~28 güne inebiliyordu).
 */
export async function fetchPrayerCalendar(
  lat: number,
  lng: number,
  method = 13,
): Promise<PrayerCalendar> {
  const now = new Date();
  const monthRequests = [0, 1, 2].map(async (monthOffset) => {
    const target = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
    const url = `https://api.aladhan.com/v1/calendar/${target.getFullYear()}/${target.getMonth() + 1}?latitude=${lat}&longitude=${lng}&method=${method}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Namaz takvimi alınamadı (${response.status})`);
    const payload = await response.json();
    return Array.isArray(payload?.data) ? payload.data : [];
  });

  const schedule: PrayerCalendar = {};
  const months = await Promise.all(monthRequests);
  for (const source of months.flat()) {
    const isoDate = apiDateToIso(source?.date?.gregorian?.date);
    if (!isoDate) continue;
    const normalized = {
      Fajr: normalizeApiTime(source?.timings?.Fajr),
      Sunrise: normalizeApiTime(source?.timings?.Sunrise),
      Dhuhr: normalizeApiTime(source?.timings?.Dhuhr),
      Asr: normalizeApiTime(source?.timings?.Asr),
      Maghrib: normalizeApiTime(source?.timings?.Maghrib),
      Isha: normalizeApiTime(source?.timings?.Isha),
    };
    if (Object.values(normalized).some((value) => value == null)) continue;
    schedule[isoDate] = {
      ...(normalized as Omit<PrayerCalendarDay, "readable" | "hijri">),
      readable: source?.date?.readable ?? source?.date?.gregorian?.date ?? "",
      hijri: source?.date?.hijri?.date ?? "",
    };
  }
  if (Object.keys(schedule).length === 0) throw new Error("Namaz takvimi boş döndü");
  return schedule;
}

// ─── Çevrimdışı takvim önbelleği ──────────────────────────────────────────────
const CALENDAR_CACHE_KEY = "prayer_calendar_cache";
/** Bu kadar günden az kapsam kalınca takvim yeniden indirilir. */
const MIN_CALENDAR_DAYS = 30;
/** Vakitlerin fark edilir biçimde değişmediği mesafe. */
const SAME_PLACE_KM = 25;

interface CalendarCache {
  lat: number;
  lng: number;
  method: number;
  days: PrayerCalendar;
}

/** İki nokta arası mesafe (km, haversine). */
export function distanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

async function readCalendarCache(
  lat: number,
  lng: number,
  method: number,
  maxKm: number,
): Promise<PrayerCalendar | null> {
  try {
    const raw = await AsyncStorage.getItem(CALENDAR_CACHE_KEY);
    const cache: CalendarCache | null = raw ? JSON.parse(raw) : null;
    if (!cache?.days || cache.method !== method) return null;
    return distanceKm(cache, { lat, lng }) <= maxKm ? cache.days : null;
  } catch {
    return null;
  }
}

/**
 * ~3 aylık takvim: aynı yer/yöntem için yeterli kapsam varsa önbellekten,
 * yoksa ağdan. İndirilen takvim çevrimdışı kullanım için saklanır.
 */
export async function getPrayerCalendar(
  lat: number,
  lng: number,
  method: number,
): Promise<PrayerCalendar> {
  const cached = await readCalendarCache(lat, lng, method, 1);
  if (cached) {
    const horizon = new Date();
    horizon.setDate(horizon.getDate() + MIN_CALENDAR_DAYS);
    if (cached[toDateKey()] && cached[toDateKey(horizon)]) return cached;
  }
  const days = await fetchPrayerCalendar(lat, lng, method);
  const cache: CalendarCache = { lat, lng, method, days };
  await AsyncStorage.setItem(CALENDAR_CACHE_KEY, JSON.stringify(cache)).catch(
    () => {},
  );
  return days;
}

/** İnternet yokken bugünün vakitleri (takvim önbelleğinden); yoksa null. */
export async function getCachedToday(
  lat: number,
  lng: number,
  method: number,
): Promise<{
  timings: Omit<PrayerCalendarDay, "readable" | "hijri">;
  date: { readable: string; hijri: { date: string } };
} | null> {
  const days = await readCalendarCache(lat, lng, method, SAME_PLACE_KM);
  const day = days?.[toDateKey()];
  if (!day) return null;
  const { readable, hijri, ...timings } = day;
  return { timings, date: { readable, hijri: { date: hijri } } };
}

export interface LocationInfo {
  name: string | null;
  countryCode: string | null;
}

/**
 * Ters coğrafi kod: hem okunabilir konum adını hem de ülke ISO kodunu (alpha-2)
 * döner. Ülke kodu, otomatik vakit hesaplama yöntemi seçimi için kullanılır.
 */
export async function fetchLocationInfo(
  lat: number,
  lng: number,
): Promise<LocationInfo> {
  try {
    const url = `https://api.opencagedata.com/geocode/v1/json?q=${lat}+${lng}&key=${Config.opencageApiKey}&language=tr&no_annotations=1&min_confidence=1&limit=1`;
    const resp = await fetch(url);
    const data = await resp.json();
    if (!data?.results?.length) return { name: null, countryCode: null };
    const c = data.results[0].components;
    const state = c.state || c.province || "";
    const district =
      c.state_district || c.county || c.city_district || c.suburb || "";
    const name =
      state && district ? `${state}, ${district}` : state || district || null;
    const countryCode = (
      c.country_code ||
      c["ISO_3166-1_alpha-2"] ||
      ""
    )
      .toString()
      .toLowerCase() || null;
    return { name, countryCode };
  } catch {
    return { name: null, countryCode: null };
  }
}

export async function fetchLocationName(
  lat: number,
  lng: number,
): Promise<string | null> {
  return (await fetchLocationInfo(lat, lng)).name;
}

export async function fetchQiblaAngle(
  lat: number,
  lng: number,
): Promise<number | undefined> {
  try {
    const response = await fetch(`https://api.aladhan.com/v1/qibla/${lat}/${lng}`);
    const json = await response.json();
    const direction = json?.data?.direction;
    return typeof direction === "number" && Number.isFinite(direction) ? direction : undefined;
  } catch (e) {
    if (__DEV__) console.log("Kıble açısı alınamadı:", e);
    return undefined;
  }
}
