import {
  DailyWeather,
  fetchCurrentWeather,
  fetchForecast,
  WeatherData,
} from "@/services/weatherService";
import { toDateKey } from "@/utils/dateKey";
import { useCallback, useEffect, useRef, useState } from "react";

export type WeatherError = "network" | "missing_location" | null;

type Coords = {
  lat: number;
  lng: number;
};

const REFRESH_THROTTLE_MS = 60 * 60 * 1000; // 1 saat

export function useCurrentWeather(coords?: Coords | null) {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [forecast, setForecast] = useState<DailyWeather[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<WeatherError>(null);
  const mounted = useRef(true);
  // Son başarılı yükleme zamanı — manuel refresh throttle'ı için
  const lastLoadedAt = useRef<number | null>(null);

  const load = useCallback(async () => {
    if (!coords) {
      setError("missing_location");
      setWeather(null);
      setForecast([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const [data, forecastData] = await Promise.all([
      fetchCurrentWeather(coords.lat, coords.lng),
      fetchForecast(coords.lat, coords.lng, 5),
    ]);
    if (!mounted.current) return;

    if (!data) {
      setError("network");
      setWeather(null);
      setForecast([]);
    } else {
      setWeather(data);
      // Önbellek gece yarısını aşmış olabilir; geçmiş günleri gösterme.
      const today = toDateKey();
      setForecast(forecastData.filter((day) => day.date >= today));
      lastLoadedAt.current = Date.now();
    }
    setLoading(false);
  }, [coords]);

  // Manuel refresh: son yüklemeden 1 saat geçmediyse işlem yapma
  const refresh = useCallback(() => {
    if (
      lastLoadedAt.current !== null &&
      Date.now() - lastLoadedAt.current < REFRESH_THROTTLE_MS
    ) {
      return;
    }
    load();
  }, [load]);

  useEffect(() => {
    mounted.current = true;
    load(); // İlk yüklemede throttle uygulanmaz
    return () => {
      mounted.current = false;
    };
  }, [load]);

  return { weather, forecast, loading, error, refresh };
}
