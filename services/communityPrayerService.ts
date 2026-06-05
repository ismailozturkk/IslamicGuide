import { supabase } from "@/database/supabase";

export interface PrayerRequest {
  id: string;
  content: string;
  user_id: string;
  prayer_count: number;
  target_count: number;
  category: string;
  created_at: string;
  language: string;
}

export type PrayerPreview = Pick<
  PrayerRequest,
  "id" | "content" | "category" | "prayer_count" | "target_count" | "created_at"
>;

const CACHE_TTL_MS = 4 * 60 * 1000;
export const PRAYER_REQUEST_COOLDOWN_MS = 4 * 60 * 60 * 1000;
export const PRAYER_REQUEST_EXPIRY_MS = 30 * 24 * 60 * 60 * 1000;

type CacheEntry = {
  timestamp: number;
  requests: PrayerRequest[];
};

const requestCache = new Map<string, CacheEntry>();
const inflightRequests = new Map<string, Promise<PrayerRequest[]>>();

const getExpiryCutoffIso = () =>
  new Date(Date.now() - PRAYER_REQUEST_EXPIRY_MS).toISOString();

const visibleRequests = (requests: PrayerRequest[]) => {
  const cutoff = Date.now() - PRAYER_REQUEST_EXPIRY_MS;
  return requests.filter(
    (request) =>
      request.prayer_count < request.target_count &&
      new Date(request.created_at).getTime() >= cutoff,
  );
};

const nonExpiredRequests = (requests: PrayerRequest[]) => {
  const cutoff = Date.now() - PRAYER_REQUEST_EXPIRY_MS;
  return requests.filter(
    (request) => new Date(request.created_at).getTime() >= cutoff,
  );
};

export const cleanupExpiredPrayerRequests = async () => {
  const { error } = await supabase
    .from("prayer_requests")
    .delete()
    .lt("created_at", getExpiryCutoffIso());

  if (error) throw error;
};

export const getCachedPrayerRequests = (
  language: string,
): PrayerRequest[] | null => {
  const cached = requestCache.get(language);
  if (!cached) return null;
  return visibleRequests(cached.requests);
};

export const getPrayerRequests = async (
  language: string,
  options?: { force?: boolean },
): Promise<PrayerRequest[]> => {
  const cached = requestCache.get(language);
  const isFresh = cached && Date.now() - cached.timestamp < CACHE_TTL_MS;

  if (!options?.force && isFresh) {
    return visibleRequests(cached.requests);
  }

  const inflightKey = `${language}:${options?.force ? "force" : "normal"}`;
  const inflight = inflightRequests.get(inflightKey);
  if (inflight) return inflight;

  const request = (async () => {
    try {
      await cleanupExpiredPrayerRequests().catch(() => {});

      const { data, error } = await supabase
        .from("prayer_requests")
        .select("*")
        .eq("language", language)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const requests = (data ?? []) as PrayerRequest[];
      requestCache.set(language, {
        timestamp: Date.now(),
        requests,
      });
      return visibleRequests(requests);
    } finally {
      inflightRequests.delete(inflightKey);
    }
  })();

  inflightRequests.set(inflightKey, request);
  return request;
};

export const getPrayerRequestCooldown = async (
  userId: string,
  language: string,
) => {
  const { data, error } = await supabase
    .from("prayer_requests")
    .select("created_at")
    .eq("user_id", userId)
    .eq("language", language)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data?.created_at) {
    return { lastCreatedAt: null as string | null, remainingMs: 0 };
  }

  const createdAtMs = new Date(data.created_at).getTime();
  const remainingMs = Math.max(
    0,
    PRAYER_REQUEST_COOLDOWN_MS - (Date.now() - createdAtMs),
  );

  return { lastCreatedAt: data.created_at as string, remainingMs };
};

export const getUserPrayerRequests = async (
  userId: string,
  language: string,
): Promise<PrayerRequest[]> => {
  await cleanupExpiredPrayerRequests().catch(() => {});

  const { data, error } = await supabase
    .from("prayer_requests")
    .select("*")
    .eq("user_id", userId)
    .eq("language", language)
    .gte("created_at", getExpiryCutoffIso())
    .order("created_at", { ascending: false });

  if (error) throw error;

  return nonExpiredRequests((data ?? []) as PrayerRequest[]);
};

export const getRecentPrayerRequests = async (
  language: string,
  limit = 3,
): Promise<PrayerPreview[]> => {
  const requests = await getPrayerRequests(language);
  return requests.slice(0, limit);
};

export const updateCachedPrayerRequests = (
  language: string,
  updater: (requests: PrayerRequest[]) => PrayerRequest[],
) => {
  const cached = requestCache.get(language);
  if (!cached) return;

  requestCache.set(language, {
    timestamp: Date.now(),
    requests: updater(cached.requests),
  });
};

export const invalidatePrayerRequestCache = (language?: string) => {
  if (language) {
    requestCache.delete(language);
    return;
  }

  requestCache.clear();
};
