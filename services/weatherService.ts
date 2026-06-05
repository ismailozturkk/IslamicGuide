import AsyncStorage from "@react-native-async-storage/async-storage";

export interface WeatherData {
  tempC: number;
  feelsLikeC: number;
  humidity: number;
  windKph: number;
  minC: number;
  maxC: number;
  conditionCode: number;
  conditionLabel: string;
  conditionEmoji: string;
  conditionColor: string;
  isDay: boolean;
}

export interface DailyWeather {
  date: string;
  dayLabel: string;
  conditionCode: number;
  conditionLabel: string;
  conditionEmoji: string;
  conditionColor: string;
  minC: number;
  maxC: number;
  precipPct: number;
  windKph: number;
}

interface WMOMeta {
  label: string;
  emoji: string;
  color: string;
}

const WMO_MAP: Record<number, WMOMeta> = {
  0: { label: "Açık", emoji: "☀️", color: "#FFD34D" },
  1: { label: "Çoğunlukla Açık", emoji: "🌤️", color: "#FFB347" },
  2: { label: "Parçalı Bulutlu", emoji: "⛅", color: "#B0C4DE" },
  3: { label: "Kapalı", emoji: "☁️", color: "#8899AA" },
  45: { label: "Sisli", emoji: "🌫️", color: "#9EB0C0" },
  48: { label: "Dondurucu Sis", emoji: "🌫️", color: "#9EB0C0" },
  51: { label: "Hafif Çisenti", emoji: "🌦️", color: "#4FC3F7" },
  53: { label: "Çisenti", emoji: "🌦️", color: "#4FC3F7" },
  55: { label: "Yoğun Çisenti", emoji: "🌧️", color: "#039BE5" },
  61: { label: "Hafif Yağmur", emoji: "🌧️", color: "#039BE5" },
  63: { label: "Yağmurlu", emoji: "🌧️", color: "#0288D1" },
  65: { label: "Şiddetli Yağmur", emoji: "🌧️", color: "#0277BD" },
  71: { label: "Hafif Kar", emoji: "🌨️", color: "#B0E0E6" },
  73: { label: "Kar", emoji: "❄️", color: "#87CEEB" },
  75: { label: "Yoğun Kar", emoji: "❄️", color: "#87CEEB" },
  80: { label: "Sağanak", emoji: "🌦️", color: "#00BCD4" },
  81: { label: "Sağanak Yağış", emoji: "🌧️", color: "#0097A7" },
  82: { label: "Şiddetli Sağanak", emoji: "⛈️", color: "#7B1FA2" },
  95: { label: "Gök Gürültülü", emoji: "⛈️", color: "#7B1FA2" },
  96: { label: "Dolu", emoji: "⛈️", color: "#6A1B9A" },
  99: { label: "Yoğun Dolu", emoji: "⛈️", color: "#4A148C" },
};

type CacheEntry<T> = {
  data: T;
  expiresAt: number;
};

// Katman 1: uygulama oturumu boyunca geçerli bellek cache'i
const memCache = new Map<string, CacheEntry<unknown>>();

const TTL_CURRENT = 60 * 60 * 1000;   // 1 saat
const TTL_FORECAST = 3 * 60 * 60 * 1000; // 3 saat
const STORAGE_PREFIX = "weather_cache:";
const TR_DAYS = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];

function decodeWMO(code: number): WMOMeta {
  return (
    WMO_MAP[code] ?? { label: "Bilinmiyor", emoji: "🌡️", color: "#8899AA" }
  );
}

function timeoutSignal(ms: number): AbortSignal {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}

async function readStorage<T>(key: string): Promise<CacheEntry<T> | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return null;
    return JSON.parse(raw) as CacheEntry<T>;
  } catch {
    return null;
  }
}

async function writeStorage<T>(key: string, entry: CacheEntry<T>): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // AsyncStorage yazma hatası kritik değil; devam et
  }
}

/**
 * İki katmanlı cache:
 * 1. Bellek (hızlı, oturum bazlı)
 * 2. AsyncStorage (kalıcı, uygulama yeniden başlamalara karşı dayanıklı)
 *
 * 429/502 gibi geçici sunucu hatalarında süresi dolmuş cache verisi
 * döndürülür (stale-on-error), böylece kullanıcı eski veriyi görmeye
 * devam eder ve tekrar istek atılmaz.
 */
async function cached<T>(
  key: string,
  ttlMs: number,
  fn: () => Promise<T | null>,
): Promise<T | null> {
  const now = Date.now();

  // 1. Bellek cache kontrolü
  const mem = memCache.get(key) as CacheEntry<T> | undefined;
  if (mem && now < mem.expiresAt) return mem.data;

  // 2. AsyncStorage cache kontrolü
  const stored = await readStorage<T>(key);
  if (stored && now < stored.expiresAt) {
    memCache.set(key, stored); // belleğe al, bir sonraki çağrı hızlı olsun
    return stored.data;
  }

  // 3. Ağ isteği
  const data = await fn();

  if (data !== null) {
    const entry: CacheEntry<T> = { data, expiresAt: now + ttlMs };
    memCache.set(key, entry);
    writeStorage(key, entry); // asenkron yaz, beklemiyoruz
    return data;
  }

  // 4. İstek başarısız oldu; varsa süresi dolmuş eski veriyi kullan
  const stale = stored ?? mem;
  if (stale) return stale.data;

  return null;
}

export async function fetchCurrentWeather(
  lat: number,
  lon: number,
): Promise<WeatherData | null> {
  const key = `current:${lat.toFixed(2)}:${lon.toFixed(2)}`;

  return cached(key, TTL_CURRENT, async () => {
    try {
      const currentFields = [
        "temperature_2m",
        "apparent_temperature",
        "relative_humidity_2m",
        "wind_speed_10m",
        "weather_code",
        "is_day",
      ].join(",");

      const dailyFields = "temperature_2m_min,temperature_2m_max";

      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=${currentFields}&daily=${dailyFields}&wind_speed_unit=kmh&timezone=auto&forecast_days=1`;

      const response = await fetch(url, { signal: timeoutSignal(9000) });

      if (!response.ok) {
        console.warn(`Open-Meteo Error: ${response.status}`);
        return null; // cached() süresi dolmuş veriyi fallback olarak kullanır
      }

      const json = await response.json();
      const current = json.current;
      const daily = json.daily;

      if (!current) return null;

      const code = current.weather_code as number;
      const meta = decodeWMO(code);

      return {
        tempC: Math.round(current.temperature_2m),
        feelsLikeC: Math.round(current.apparent_temperature),
        humidity: current.relative_humidity_2m,
        windKph: Math.round(current.wind_speed_10m),
        minC: Math.round(
          daily?.temperature_2m_min?.[0] ?? current.temperature_2m - 3,
        ),
        maxC: Math.round(
          daily?.temperature_2m_max?.[0] ?? current.temperature_2m + 3,
        ),
        conditionCode: code,
        conditionLabel: meta.label,
        conditionEmoji: meta.emoji,
        conditionColor: meta.color,
        isDay: current.is_day === 1,
      };
    } catch (error) {
      console.error("fetchCurrentWeather hatası:", error);
      return null;
    }
  });
}

function shortDayLabel(dateStr: string): string {
  const parts = dateStr.split("-");
  if (parts.length !== 3) return "---";
  const date = new Date(
    Number(parts[0]),
    Number(parts[1]) - 1,
    Number(parts[2]),
  );
  return TR_DAYS[date.getDay()] ?? "---";
}

export async function fetchForecast(
  lat: number,
  lon: number,
  days = 5,
): Promise<DailyWeather[]> {
  const forecastDays = Math.min(days, 7);
  const key = `forecast:${lat.toFixed(2)}:${lon.toFixed(2)}:${forecastDays}`;

  const result = await cached(key, TTL_FORECAST, async () => {
    try {
      const params = new URLSearchParams({
        latitude: String(lat),
        longitude: String(lon),
        daily: [
          "weather_code",
          "temperature_2m_min",
          "temperature_2m_max",
          "precipitation_probability_max",
          "wind_speed_10m_max",
        ].join(","),
        wind_speed_unit: "kmh",
        timezone: "auto",
        forecast_days: String(forecastDays),
      });

      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?${params}`,
        { signal: timeoutSignal(9000) },
      );
      if (!response.ok) {
        console.warn(`Open-Meteo Forecast Error: ${response.status}`);
        return null;
      }

      const json = await response.json();
      const daily = json.daily;
      if (!daily?.time?.length) return null;

      return daily.time.map((date: string, index: number) => {
        const code = daily.weather_code[index] as number;
        const meta = decodeWMO(code);

        return {
          date,
          dayLabel: shortDayLabel(date),
          conditionCode: code,
          conditionLabel: meta.label,
          conditionEmoji: meta.emoji,
          conditionColor: meta.color,
          minC: Math.round(daily.temperature_2m_min[index]),
          maxC: Math.round(daily.temperature_2m_max[index]),
          precipPct: daily.precipitation_probability_max[index] ?? 0,
          windKph: Math.round(daily.wind_speed_10m_max[index] ?? 0),
        };
      });
    } catch {
      return null;
    }
  });

  return result ?? [];
}
