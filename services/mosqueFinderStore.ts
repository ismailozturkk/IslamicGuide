import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type Mosque = {
  id: string;
  osmType: "node" | "way";
  osmId: number;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  distance?: number;
};

type Coordinate = {
  latitude: number;
  longitude: number;
};

type CachedArea = Coordinate & {
  radius: number;
  fetchedAt: number;
};

type OverpassElement = {
  type: "node" | "way";
  id: number;
  lat?: number;
  lon?: number;
  center?: {
    lat: number;
    lon: number;
  };
  tags?: Record<string, string>;
};

type MosqueStore = {
  mosques: Mosque[];
  cachedAreas: CachedArea[];
  hydrated: boolean;
  loading: boolean;
  error: string | null;
  fetchMosquesAround: (center: Coordinate, radius: number) => Promise<void>;
  hasCachedArea: (center: Coordinate, radius: number) => boolean;
  clearError: () => void;
  setHydrated: (hydrated: boolean) => void;
};

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

const CACHE_RADIUS_BUFFER = 0.65;
const OVERPASS_TIMEOUT_SECONDS = 8;
const REQUEST_TIMEOUT_MS = 12000;
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_CACHED_AREAS = 80;
const MAX_CACHED_MOSQUES = 800;
let activeRequestKey: string | null = null;

export function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const earthRadius = 6371000;
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;

  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(distance: number): string {
  if (distance < 1000) return `${Math.round(distance)} m`;
  return `${(distance / 1000).toFixed(1)} km`;
}

function getBoundingBox(center: Coordinate, radius: number) {
  const latDelta = radius / 111320;
  const latRad = (center.latitude * Math.PI) / 180;
  const lonDelta = radius / (111320 * Math.max(Math.cos(latRad), 0.25));

  return {
    south: center.latitude - latDelta,
    west: center.longitude - lonDelta,
    north: center.latitude + latDelta,
    east: center.longitude + lonDelta,
  };
}

function buildOverpassQuery(center: Coordinate, radius: number): string {
  const bbox = getBoundingBox(center, radius);
  const bounds = [
    bbox.south.toFixed(6),
    bbox.west.toFixed(6),
    bbox.north.toFixed(6),
    bbox.east.toFixed(6),
  ].join(",");

  return `
    [out:json][timeout:${OVERPASS_TIMEOUT_SECONDS}];
    (
      node["amenity"="place_of_worship"]["religion"="muslim"](${bounds});
      way["amenity"="place_of_worship"]["religion"="muslim"](${bounds});
    );
    out center tags qt;
  `;
}

function formatAddress(tags: Record<string, string> = {}): string {
  const streetLine = [tags["addr:street"], tags["addr:housenumber"]]
    .filter(Boolean)
    .join(" ");
  const parts = [
    streetLine,
    tags["addr:neighbourhood"],
    tags["addr:suburb"],
    tags["addr:district"],
    tags["addr:city"],
  ].filter(Boolean);

  return parts.join(", ") || tags.description || "Adres bilgisi yok";
}

function buildRequestKey(center: Coordinate, radius: number) {
  return `${center.latitude.toFixed(5)}:${center.longitude.toFixed(5)}:${Math.round(radius)}`;
}

function normalizeMosque(element: OverpassElement): Mosque | null {
  const latitude = element.lat ?? element.center?.lat;
  const longitude = element.lon ?? element.center?.lon;

  if (typeof latitude !== "number" || typeof longitude !== "number") {
    return null;
  }

  const tags = element.tags ?? {};

  return {
    id: `${element.type}-${element.id}`,
    osmType: element.type,
    osmId: element.id,
    name: tags.name || tags["name:tr"] || "İsimsiz Cami",
    address: formatAddress(tags),
    latitude,
    longitude,
  };
}

async function requestOverpass(query: string): Promise<OverpassElement[]> {
  let lastError: unknown = null;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Overpass HTTP ${response.status}`);
      }

      const data = await response.json();
      return Array.isArray(data.elements) ? data.elements : [];
    } catch (error) {
      lastError = error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Overpass API yanıt vermedi.");
}

function isAreaCovered(areas: CachedArea[], center: Coordinate, radius: number) {
  const now = Date.now();

  return areas.some((area) => {
    if (now - area.fetchedAt > CACHE_TTL_MS) {
      return false;
    }

    const distance = haversineDistance(
      area.latitude,
      area.longitude,
      center.latitude,
      center.longitude,
    );

    return distance + radius * CACHE_RADIUS_BUFFER <= area.radius;
  });
}

function removeExpiredAreas(areas: CachedArea[]) {
  const now = Date.now();
  return areas.filter((area) => now - area.fetchedAt <= CACHE_TTL_MS);
}

function limitCachedAreas(areas: CachedArea[]) {
  return [...areas]
    .sort((a, b) => b.fetchedAt - a.fetchedAt)
    .slice(0, MAX_CACHED_AREAS);
}

function limitCachedMosques(mosques: Mosque[]) {
  return mosques.slice(-MAX_CACHED_MOSQUES);
}

function getOverpassErrorMessage(error: unknown) {
  if (!(error instanceof Error)) {
    return "Camiler yüklenirken bir sorun oluştu.";
  }

  if (error.message.includes("504") || error.name === "AbortError") {
    return "Cami verisi şu an yoğunluktan alınamadı. Biraz sonra tekrar deneyin.";
  }

  return error.message;
}

export const useMosqueStore = create<MosqueStore>()(
  persist(
    (set, get) => ({
      mosques: [],
      cachedAreas: [],
      hydrated: false,
      loading: false,
      error: null,

      hasCachedArea: (center, radius) =>
        isAreaCovered(get().cachedAreas, center, radius),

      clearError: () => set({ error: null }),

      setHydrated: (hydrated) => set({ hydrated }),

      fetchMosquesAround: async (center, radius) => {
        const requestKey = buildRequestKey(center, radius);
        if (activeRequestKey === requestKey) {
          return;
        }

        const activeCachedAreas = removeExpiredAreas(get().cachedAreas);

        if (activeCachedAreas.length !== get().cachedAreas.length) {
          set({ cachedAreas: activeCachedAreas });
        }

        if (isAreaCovered(activeCachedAreas, center, radius)) {
          set({ loading: false, error: null });
          return;
        }

        activeRequestKey = requestKey;
        set({ loading: true, error: null });

        try {
          const elements = await requestOverpass(
            buildOverpassQuery(center, radius),
          );
          const fetchedMosques = elements
            .map(normalizeMosque)
            .filter((mosque): mosque is Mosque => {
              if (!mosque) return false;
              return (
                haversineDistance(
                  center.latitude,
                  center.longitude,
                  mosque.latitude,
                  mosque.longitude,
                ) <= radius
              );
            });

          const merged = new Map(
            get().mosques.map((mosque) => [mosque.id, mosque]),
          );
          fetchedMosques.forEach((mosque) => merged.set(mosque.id, mosque));

          set((state) => ({
            mosques: limitCachedMosques(Array.from(merged.values())),
            cachedAreas: limitCachedAreas([
              ...state.cachedAreas,
              { ...center, radius, fetchedAt: Date.now() },
            ]),
            loading: false,
          }));
        } catch (error) {
          if (error instanceof Error && error.name === "AbortError") {
            // İptal edildiğinde log atmaya gerek yok veya sadece console.log ile geçilebilir
          } else {
            console.warn("Camiler Overpass API ile alınamadı:", error);
          }
          set({
            loading: false,
            error: getOverpassErrorMessage(error),
          });
        } finally {
          if (activeRequestKey === requestKey) {
            activeRequestKey = null;
          }
        }
      },
    }),
    {
      name: "mosque_finder_cache",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        mosques: state.mosques,
        cachedAreas: state.cachedAreas,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
