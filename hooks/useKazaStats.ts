import { useSettings } from "@/context/SettingsContext";
import { useUserContent } from "@/context/UserContentContext";
import { useWorship } from "@/context/WorshipContext";
import { useMemo } from "react";

export interface KazaStats {
  kaza: number;
  totalObligated: number;
  totalDone: number;
}

/**
 * Kaza namaz istatistiklerini hesaplar.
 * userMeta zaten uygulama açılışında UserContentContext tarafından çekildiğinden,
 * ProfilScreen'e girilmeden önce de doğru sonuç döner.
 *
 * Kullanım:
 *   const kazaStats = useKazaStats();
 *   if (kazaStats) { // null döner: özellik kapalıysa veya doğum tarihi yoksa
 *     console.log(kazaStats.kaza);
 *   }
 */
export function useKazaStats(): KazaStats | null {
  const { settingsState: settings } = useSettings();
  const { userMeta } = useUserContent();
  const { worshipState } = useWorship();

  return useMemo(() => {
    const { birthDay, birthMonth, birthYear } = userMeta;
    if (!settings.showKazaNamaz || !birthDay || !birthMonth || !birthYear) return null;

    const pad = (n: number) => String(n).padStart(2, "0");
    const toKey = (d: Date) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    const farzStart = new Date(
      birthYear + settings.kazaFarzAge,
      birthMonth - 1,
      birthDay,
    );
    farzStart.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (farzStart > today) {
      return { kaza: 0, totalObligated: 0, totalDone: 0 };
    }

    const totalDays =
      Math.round((today.getTime() - farzStart.getTime()) / 86400000) + 1;
    const totalObligated = totalDays * 5;
    const farzStartStr = toKey(farzStart);
    const todayStr = toKey(today);

    let totalDone = 0;
    Object.entries(worshipState.worshipHistory).forEach(([k, prayers]) => {
      if (k >= farzStartStr && k <= todayStr)
        totalDone += (prayers as number[]).length;
    });

    return {
      kaza: Math.max(0, totalObligated - totalDone),
      totalObligated,
      totalDone,
    };
  }, [
    settings.showKazaNamaz,
    settings.kazaFarzAge,
    userMeta,
    worshipState.worshipHistory,
  ]);
}
