import { toDateKey } from "@/utils/dateKey";

// Expo Router bu dosyayı route olarak algılamasın diye gerekli default export.
export default function IslamicEventsData() {
  return null;
}

// app/data/islamic-events.ts
export type IslamicEventType =
  | "regaip"
  | "mirac"
  | "berat"
  | "ramazan"
  | "kadir"
  | "ramazan_bayrami"
  | "kurban_bayrami"
  | "hicri_yilbasi"
  | "asure"
  | "mevlid"
  | "uc_aylar"
  | "cuma";

export interface IslamicEvent {
  id: string;
  type: IslamicEventType;
  name: string;
  date: string; // YYYY-MM-DD
  description: string;
  color: string;
}

const descriptions: Record<IslamicEventType, string> = {
  regaip:
    "Rahmet ve mağfiret gecesi Regaip Kandili. Üç ayların ilk cuma gecesidir.",
  mirac:
    "Peygamber Efendimiz'in (s.a.v) Mescid-i Haram'dan Mescid-i Aksa'ya, oradan da göğe yükseldiği kutlu gece.",
  berat:
    "Günahların affedildiği, rızıkların taksim edildiği mübarek Berat Kandili.",
  ramazan: "On bir ayın sultanı, rahmet ve mağfiret ayı Ramazan'ın başlangıcı.",
  kadir:
    "Kur'an-ı Kerim'in indirilmeye başlandığı, bin aydan daha hayırlı Kadir Gecesi.",
  ramazan_bayrami:
    "Başı rahmet, ortası mağfiret, sonu cehennemden kurtuluş olan Ramazan ayının bayramı.",
  kurban_bayrami:
    "Hz. İbrahim'in sadakatinin ve Allah'a teslimiyetinin sembolü Kurban Bayramı.",
  hicri_yilbasi:
    "Peygamber Efendimiz'in (s.a.v) Mekke'den Medine'ye hicretini esas alan Hicri takvimin ilk günü.",
  asure:
    "Muharrem ayının 10. günü. Birçok peygamberin hayatında dönüm noktası olan olayların yaşandığı gün.",
  mevlid:
    "Peygamber Efendimiz Hz. Muhammed'in (s.a.v) dünyayı teşrif ettiği kutlu gece.",
  uc_aylar:
    "Rahmet, bereket ve mağfiret mevsimi Üç Aylar'ın (Recep, Şaban, Ramazan) başlangıcı.",
  cuma: "Müminlerin haftalık bayramı. Öğle vaktinde cemaatle kılınması farz olan, hutbeli özel bir ibadettir.",
};

export const ISLAMIC_EVENTS: Omit<IslamicEvent, "description">[] = [
  // ─── 2025 ───────────────────────────────────────────────────────────────────
  {
    id: "2025-01-01-uc",
    type: "uc_aylar",
    name: "Üç Aylar Başlangıcı",
    date: "2025-01-01",
    color: "#4ade80",
  },
  {
    id: "2025-01-02-reg",
    type: "regaip",
    name: "Regaip Kandili",
    date: "2025-01-02",
    color: "#fbbf24",
  },
  {
    id: "2025-01-26-mir",
    type: "mirac",
    name: "Miraç Kandili",
    date: "2025-01-26",
    color: "#fbbf24",
  },
  {
    id: "2025-02-13-ber",
    type: "berat",
    name: "Berat Kandili",
    date: "2025-02-13",
    color: "#fbbf24",
  },
  {
    id: "2025-03-01-ram",
    type: "ramazan",
    name: "Ramazan Başlangıcı",
    date: "2025-03-01",
    color: "#34d399",
  },
  {
    id: "2025-03-26-kad",
    type: "kadir",
    name: "Kadir Gecesi",
    date: "2025-03-26",
    color: "#f59e0b",
  },
  {
    id: "2025-03-30-rb",
    type: "ramazan_bayrami",
    name: "Ramazan Bayramı (1. Gün)",
    date: "2025-03-30",
    color: "#60a5fa",
  },
  {
    id: "2025-06-06-kb",
    type: "kurban_bayrami",
    name: "Kurban Bayramı (1. Gün)",
    date: "2025-06-06",
    color: "#818cf8",
  },
  {
    id: "2025-06-26-hy",
    type: "hicri_yilbasi",
    name: "Hicri Yılbaşı",
    date: "2025-06-26",
    color: "#a78bfa",
  },
  {
    id: "2025-07-05-asu",
    type: "asure",
    name: "Aşure Günü",
    date: "2025-07-05",
    color: "#f472b6",
  },
  {
    id: "2025-09-03-mev",
    type: "mevlid",
    name: "Mevlid Kandili",
    date: "2025-09-03",
    color: "#fbbf24",
  },
  {
    id: "2025-12-21-uc",
    type: "uc_aylar",
    name: "Üç Aylar Başlangıcı",
    date: "2025-12-21",
    color: "#4ade80",
  },
  {
    id: "2025-12-25-reg",
    type: "regaip",
    name: "Regaip Kandili",
    date: "2025-12-25",
    color: "#fbbf24",
  },

  // ─── 2026 ───────────────────────────────────────────────────────────────────
  {
    id: "2026-01-15-mir",
    type: "mirac",
    name: "Miraç Kandili",
    date: "2026-01-15",
    color: "#fbbf24",
  },
  {
    id: "2026-02-02-ber",
    type: "berat",
    name: "Berat Kandili",
    date: "2026-02-02",
    color: "#fbbf24",
  },
  {
    id: "2026-02-19-ram",
    type: "ramazan",
    name: "Ramazan Başlangıcı",
    date: "2026-02-19",
    color: "#34d399",
  },
  {
    id: "2026-03-16-kad",
    type: "kadir",
    name: "Kadir Gecesi",
    date: "2026-03-16",
    color: "#f59e0b",
  },
  {
    id: "2026-03-20-rb",
    type: "ramazan_bayrami",
    name: "Ramazan Bayramı (1. Gün)",
    date: "2026-03-20",
    color: "#60a5fa",
  },
  {
    id: "2026-05-27-kb",
    type: "kurban_bayrami",
    name: "Kurban Bayramı (1. Gün)",
    date: "2026-05-27",
    color: "#818cf8",
  },
  {
    id: "2026-06-16-hy",
    type: "hicri_yilbasi",
    name: "Hicri Yılbaşı",
    date: "2026-06-16",
    color: "#a78bfa",
  },
  {
    id: "2026-06-25-asu",
    type: "asure",
    name: "Aşure Günü",
    date: "2026-06-25",
    color: "#f472b6",
  },
  {
    id: "2026-08-23-mev",
    type: "mevlid",
    name: "Mevlid Kandili",
    date: "2026-08-23",
    color: "#fbbf24",
  }, // Düzenlendi: 24 -> 23 Ağustos
  {
    id: "2026-12-10-uc",
    type: "uc_aylar",
    name: "Üç Aylar Başlangıcı",
    date: "2026-12-10",
    color: "#4ade80",
  },
  {
    id: "2026-12-10-reg",
    type: "regaip",
    name: "Regaip Kandili",
    date: "2026-12-10",
    color: "#fbbf24",
  },

  // ─── 2027 ───────────────────────────────────────────────────────────────────
  {
    id: "2027-01-04-mir",
    type: "mirac",
    name: "Miraç Kandili",
    date: "2027-01-04",
    color: "#fbbf24",
  },
  {
    id: "2027-01-22-ber",
    type: "berat",
    name: "Berat Kandili",
    date: "2027-01-22",
    color: "#fbbf24",
  },
  {
    id: "2027-02-08-ram",
    type: "ramazan",
    name: "Ramazan Başlangıcı",
    date: "2027-02-08",
    color: "#34d399",
  },
  {
    id: "2027-03-05-kad",
    type: "kadir",
    name: "Kadir Gecesi",
    date: "2027-03-05",
    color: "#f59e0b",
  },
  {
    id: "2027-03-09-rb",
    type: "ramazan_bayrami",
    name: "Ramazan Bayramı (1. Gün)",
    date: "2027-03-09",
    color: "#60a5fa",
  },
  {
    id: "2027-05-16-kb",
    type: "kurban_bayrami",
    name: "Kurban Bayramı (1. Gün)",
    date: "2027-05-16",
    color: "#818cf8",
  },
  {
    id: "2027-06-06-hy",
    type: "hicri_yilbasi",
    name: "Hicri Yılbaşı",
    date: "2027-06-06",
    color: "#a78bfa",
  },
  {
    id: "2027-06-15-asu",
    type: "asure",
    name: "Aşure Günü",
    date: "2027-06-15",
    color: "#f472b6",
  },
  {
    id: "2027-08-13-mev",
    type: "mevlid",
    name: "Mevlid Kandili",
    date: "2027-08-13",
    color: "#fbbf24",
  },
  {
    id: "2027-11-29-uc",
    type: "uc_aylar",
    name: "Üç Aylar Başlangıcı",
    date: "2027-11-29",
    color: "#4ade80",
  },
  {
    id: "2027-12-02-reg",
    type: "regaip",
    name: "Regaip Kandili",
    date: "2027-12-02",
    color: "#fbbf24",
  },
  {
    id: "2027-12-24-mir2",
    type: "mirac",
    name: "Miraç Kandili",
    date: "2027-12-24",
    color: "#fbbf24",
  },

  // ─── 2028 ───────────────────────────────────────────────────────────────────
  {
    id: "2028-01-11-ber",
    type: "berat",
    name: "Berat Kandili",
    date: "2028-01-11",
    color: "#fbbf24",
  },
  {
    id: "2028-01-28-ram",
    type: "ramazan",
    name: "Ramazan Başlangıcı",
    date: "2028-01-28",
    color: "#34d399",
  },
  {
    id: "2028-02-22-kad",
    type: "kadir",
    name: "Kadir Gecesi",
    date: "2028-02-22",
    color: "#f59e0b",
  },
  {
    id: "2028-02-26-rb",
    type: "ramazan_bayrami",
    name: "Ramazan Bayramı (1. Gün)",
    date: "2028-02-26",
    color: "#60a5fa",
  }, // Düzenlendi: 27 -> 26 Şubat
  {
    id: "2028-05-04-kb",
    type: "kurban_bayrami",
    name: "Kurban Bayramı (1. Gün)",
    date: "2028-05-04",
    color: "#818cf8",
  }, // Düzenlendi: 05 -> 04 Mayıs
  {
    id: "2028-05-24-hy",
    type: "hicri_yilbasi",
    name: "Hicri Yılbaşı",
    date: "2028-05-24",
    color: "#a78bfa",
  }, // Düzenlendi: 25 -> 24 Mayıs
  {
    id: "2028-06-02-asu",
    type: "asure",
    name: "Aşure Günü",
    date: "2028-06-02",
    color: "#f472b6",
  }, // Düzenlendi: 03 -> 02 Haziran
  {
    id: "2028-08-01-mev",
    type: "mevlid",
    name: "Mevlid Kandili",
    date: "2028-08-01",
    color: "#fbbf24",
  }, // Düzenlendi: 02 -> 01 Ağustos
  {
    id: "2028-11-17-uc",
    type: "uc_aylar",
    name: "Üç Aylar Başlangıcı",
    date: "2028-11-17",
    color: "#4ade80",
  }, // Düzenlendi: 18 -> 17 Kasım
  {
    id: "2028-11-20-reg",
    type: "regaip",
    name: "Regaip Kandili",
    date: "2028-11-20",
    color: "#fbbf24",
  }, // Düzenlendi: 23 -> 20 Kasım
  {
    id: "2028-12-10-mir",
    type: "mirac",
    name: "Miraç Kandili",
    date: "2028-12-10",
    color: "#fbbf24",
  }, // Düzenlendi: 13 -> 10 Aralık
  {
    id: "2028-12-28-ber2",
    type: "berat",
    name: "Berat Kandili",
    date: "2028-12-28",
    color: "#fbbf24",
  }, // Düzenlendi: 30 -> 28 Aralık

  // ─── 2029 ───────────────────────────────────────────────────────────────────
  {
    id: "2029-01-14-ram",
    type: "ramazan",
    name: "Ramazan Başlangıcı",
    date: "2029-01-14",
    color: "#34d399",
  }, // Düzenlendi: 16 -> 14 Ocak
  {
    id: "2029-02-08-kad",
    type: "kadir",
    name: "Kadir Gecesi",
    date: "2029-02-08",
    color: "#f59e0b",
  }, // Düzenlendi: 10 -> 08 Şubat
  {
    id: "2029-02-13-rb",
    type: "ramazan_bayrami",
    name: "Ramazan Bayramı (1. Gün)",
    date: "2029-02-13",
    color: "#60a5fa",
  }, // Düzenlendi: 14 -> 13 Şubat
  {
    id: "2029-04-23-kb",
    type: "kurban_bayrami",
    name: "Kurban Bayramı (1. Gün)",
    date: "2029-04-23",
    color: "#818cf8",
  }, // Düzenlendi: 24 -> 23 Nisan
  {
    id: "2029-05-14-hy",
    type: "hicri_yilbasi",
    name: "Hicri Yılbaşı",
    date: "2029-05-14",
    color: "#a78bfa",
  },
  {
    id: "2029-05-23-asu",
    type: "asure",
    name: "Aşure Günü",
    date: "2029-05-23",
    color: "#f472b6",
  },
  {
    id: "2029-07-22-mev",
    type: "mevlid",
    name: "Mevlid Kandili",
    date: "2029-07-22",
    color: "#fbbf24",
  }, // Düzenlendi: 23 -> 22 Temmuz
  {
    id: "2029-11-06-uc",
    type: "uc_aylar",
    name: "Üç Aylar Başlangıcı",
    date: "2029-11-06",
    color: "#4ade80",
  }, // Düzenlendi: 07 -> 06 Kasım
  {
    id: "2029-11-08-reg",
    type: "regaip",
    name: "Regaip Kandili",
    date: "2029-11-08",
    color: "#fbbf24",
  },
  {
    id: "2029-11-29-mir",
    type: "mirac",
    name: "Miraç Kandili",
    date: "2029-11-29",
    color: "#fbbf24",
  }, // Düzenlendi: 02 Aralık -> 29 Kasım
  {
    id: "2029-12-17-ber",
    type: "berat",
    name: "Berat Kandili",
    date: "2029-12-17",
    color: "#fbbf24",
  }, // Düzenlendi: 20 -> 17 Aralık

  // ─── 2030 ───────────────────────────────────────────────────────────────────
  {
    id: "2030-01-03-ram",
    type: "ramazan",
    name: "Ramazan Başlangıcı",
    date: "2030-01-03",
    color: "#34d399",
  }, // Düzenlendi: 05 -> 03 Ocak
  {
    id: "2030-01-29-kad",
    type: "kadir",
    name: "Kadir Gecesi",
    date: "2030-01-29",
    color: "#f59e0b",
  }, // Düzenlendi: 30 -> 29 Ocak
  {
    id: "2030-02-02-rb",
    type: "ramazan_bayrami",
    name: "Ramazan Bayramı (1. Gün)",
    date: "2030-02-02",
    color: "#60a5fa",
  }, // Düzenlendi: 04 -> 02 Şubat
  {
    id: "2030-04-12-kb",
    type: "kurban_bayrami",
    name: "Kurban Bayramı (1. Gün)",
    date: "2030-04-12",
    color: "#818cf8",
  }, // Düzenlendi: 13 -> 12 Nisan
  {
    id: "2030-05-03-hy",
    type: "hicri_yilbasi",
    name: "Hicri Yılbaşı",
    date: "2030-05-03",
    color: "#a78bfa",
  },
  {
    id: "2030-05-12-asu",
    type: "asure",
    name: "Aşure Günü",
    date: "2030-05-12",
    color: "#f472b6",
  },
  {
    id: "2030-07-11-mev",
    type: "mevlid",
    name: "Mevlid Kandili",
    date: "2030-07-11",
    color: "#fbbf24",
  }, // Düzenlendi: 12 -> 11 Temmuz
  {
    id: "2030-10-26-uc",
    type: "uc_aylar",
    name: "Üç Aylar Başlangıcı",
    date: "2030-10-26",
    color: "#4ade80",
  }, // Düzenlendi: 28 -> 26 Ekim
  {
    id: "2030-10-31-reg",
    type: "regaip",
    name: "Regaip Kandili",
    date: "2030-10-31",
    color: "#fbbf24",
  },
  {
    id: "2030-11-21-mir",
    type: "mirac",
    name: "Miraç Kandili",
    date: "2030-11-21",
    color: "#fbbf24",
  }, // Düzenlendi: 22 -> 21 Kasım
  {
    id: "2030-12-09-ber",
    type: "berat",
    name: "Berat Kandili",
    date: "2030-12-09",
    color: "#fbbf24",
  },
  {
    id: "2030-12-24-ram2",
    type: "ramazan",
    name: "Ramazan Başlangıcı (2. Kez)",
    date: "2030-12-24",
    color: "#34d399",
  }, // Düzenlendi: 26 -> 24 Aralık
];

const generateFridays = (
  startYear: number,
  endYear: number,
): Omit<IslamicEvent, "description">[] => {
  const fridays: Omit<IslamicEvent, "description">[] = [];
  const d = new Date(startYear, 0, 1, 12, 0, 0);

  while (d.getDay() !== 5) {
    d.setDate(d.getDate() + 1);
  }

  while (d.getFullYear() <= endYear) {
    const dateStr = toDateKey(d);
    fridays.push({
      id: `cuma-${dateStr}`,
      type: "cuma",
      name: "Cuma Günü",
      date: dateStr,
      color: "#10b981",
    });
    d.setDate(d.getDate() + 7);
  }
  return fridays;
};

const CACHED_FRIDAYS = generateFridays(2024, 2030);

export const getIslamicEvents = (): IslamicEvent[] => {
  const specialEvents = ISLAMIC_EVENTS.map((event) => ({
    ...event,
    description: descriptions[event.type],
  }));

  const specialDates = new Set(specialEvents.map((e) => e.date));

  const fridays = CACHED_FRIDAYS.filter((f) => !specialDates.has(f.date)).map(
    (f) => ({
      ...f,
      description: descriptions[f.type],
    }),
  );

  return [...specialEvents, ...fridays];
};

export const getEventByDate = (
  dateString: string,
): IslamicEvent | undefined => {
  return getIslamicEvents().find((e) => e.date === dateString);
};

export const getUpcomingEvents = (monthsAhead = 3): IslamicEvent[] => {
  const today = new Date();
  const getLocalFormat = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  const todayStr = getLocalFormat(today);

  const limit = new Date(today);
  limit.setMonth(limit.getMonth() + monthsAhead);
  const limitStr = getLocalFormat(limit);

  return getIslamicEvents()
    .filter(
      (e) => e.date >= todayStr && e.date <= limitStr && e.type !== "cuma",
    )
    .sort((a, b) => a.date.localeCompare(b.date));
};
