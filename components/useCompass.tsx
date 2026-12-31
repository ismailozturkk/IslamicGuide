// components/useCompass.tsx
//
// Kıble pusulası için tek, paylaşılan yön motoru. Hem tam ekran QiblaCompass hem
// de MainScreen'deki MiniQiblaCompass bunu kullanır.
//
// Tasarım hedefleri:
//  1) PÜRÜZSÜZLÜK — Eski kod her sensör örneğinde bir Animated.timing'i durdurup
//     yenisini başlatıyordu; 240ms'lik animasyon 160ms'de kesilince hareket
//     titriyordu. Burada bunun yerine TEK bir requestAnimationFrame döngüsü var:
//     gösterilen açı her karede hedefe doğru, kare-süresinden bağımsız (dt tabanlı)
//     üstel yumuşatma ile akar. Açı "sarılmadan" (unwrapped) sürdürülür; böylece
//     359°→0° geçişinde tam tur dönmez, hep en kısa yoldan gider.
//  2) DOĞRULUK — Birincil kaynak OS'in füzyonlu pusulasıdır (expo-location
//     watchHeadingAsync): ivmeölçer + manyetometre + jiroskop birleştirilir (tilt
//     telafisi) ve trueHeading manyetik sapma (declination) düzeltilmiş GERÇEK
//     kuzeyi verir — kıble açısı da gerçek kuzeye göre olduğundan birebir uyumlu.
//     OS başlığı yoksa manyetometreye düşülür (manyetik kuzey, eski davranış).

import * as Location from "expo-location";
import { Magnetometer } from "expo-sensors";
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated } from "react-native";

const RAD2DEG = 180 / Math.PI;

const norm360 = (v: number) => ((v % 360) + 360) % 360;

/** İki açı arasındaki en kısa farkı (-180, 180] verir. */
const shortestDiff = (from: number, to: number) => {
  let d = (to - from) % 360;
  if (d > 180) d -= 360;
  else if (d < -180) d += 360;
  return d;
};

// Hizalama histerezisi: girişte 4°, çıkışta 7° → sınırda "Hizalı/Hizasız"
// titremesini önler.
const ALIGN_ENTER_DEG = 4;
const ALIGN_EXIT_DEG = 7;

// Yumuşatma zaman sabiti (ms). Küçük = daha çevik, büyük = daha akıcı/yavaş.
const SMOOTH_TAU_MS = 110;
// Hedefe bu kadar yaklaşınca döngü durur (pil dostu); yeni veride yeniden başlar.
const CONVERGE_EPS_DEG = 0.05;
// React state (yazılı derece/hizalama) güncelleme aralığı — döngü 60fps olsa da
// metni saniyede ~10 kez tazelemek yeterli.
const HEADING_STATE_THROTTLE_MS = 100;
// Manyetometre yedeği örnekleme aralığı.
const MAG_FALLBACK_INTERVAL_MS = 50;

export interface CompassState {
  /** Kadranın derece cinsinden dönüşü (sürekli/unwrapped, = -başlık). */
  rotation: Animated.Value;
  /** Yumuşatılmış başlık 0–360 (mümkünse gerçek kuzey). */
  heading: number;
  isAligned: boolean;
  /** OS pusula doğruluğu 0–3 (3 = yüksek); bilinmiyorsa -1. */
  accuracy: number;
  hasHeading: boolean;
  /** true: gerçek kuzey (declination düzeltilmiş); false: manyetik kuzey yedeği. */
  usingTrueNorth: boolean;
  recalibrate: () => void;
}

export function useCompass(
  qiblaAngle?: number,
  active: boolean = true,
): CompassState {
  const [heading, setHeading] = useState(0);
  const [isAligned, setIsAligned] = useState(false);
  const [accuracy, setAccuracy] = useState(-1);
  const [hasHeading, setHasHeading] = useState(false);
  const [usingTrueNorth, setUsingTrueNorth] = useState(false);

  const rotation = useRef(new Animated.Value(0)).current;

  // Sürekli (sarılmamış) açılar — en kısa yol + tam tur dönmeyi önler.
  const targetRef = useRef(0); // hedef kadran dönüşü (= -başlık, sürekli)
  const displayRef = useRef(0); // gösterilen kadran dönüşü (sürekli)
  const headingContRef = useRef(0); // sürekli başlık (en kısa yol defteri)
  const hasHeadingRef = useRef(false);

  const qiblaRef = useRef(qiblaAngle ?? 0);
  const qiblaKnownRef = useRef(qiblaAngle != null);
  const alignedRef = useRef(false);
  const accuracyRef = useRef(-1);
  const trueNorthRef = useRef(false);
  const activeRef = useRef(active);

  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef(0);
  const lastHeadingStateRef = useRef(0);

  const headingSubRef = useRef<Location.LocationSubscription | null>(null);
  const magSubRef = useRef<{ remove: () => void } | null>(null);

  // ── Hizalama (histerezisli) ──────────────────────────────────────────────
  const applyAlignment = useCallback((h: number) => {
    if (!qiblaKnownRef.current) return;
    const diff = Math.abs(shortestDiff(h, qiblaRef.current));
    if (!alignedRef.current && diff <= ALIGN_ENTER_DEG) {
      alignedRef.current = true;
      setIsAligned(true);
    } else if (alignedRef.current && diff >= ALIGN_EXIT_DEG) {
      alignedRef.current = false;
      setIsAligned(false);
    }
  }, []);

  // ── Pürüzsüz render döngüsü ──────────────────────────────────────────────
  const tick = useCallback(() => {
    const now = Date.now();
    // İlk kare / kare atlama sonrası sıçramayı önlemek için dt sınırlanır.
    const dt = Math.min(Math.max(now - lastFrameRef.current, 1), 64);
    lastFrameRef.current = now;

    // Kare-süresinden bağımsız üstel yaklaşım (kritik sönümlemeli his).
    const k = 1 - Math.exp(-dt / SMOOTH_TAU_MS);
    displayRef.current += (targetRef.current - displayRef.current) * k;
    rotation.setValue(displayRef.current);

    const smoothHeading = norm360(-displayRef.current);
    if (now - lastHeadingStateRef.current >= HEADING_STATE_THROTTLE_MS) {
      lastHeadingStateRef.current = now;
      setHeading(smoothHeading);
      applyAlignment(smoothHeading);
    }

    if (Math.abs(targetRef.current - displayRef.current) < CONVERGE_EPS_DEG) {
      // Tam otur ve döngüyü durdur (yeni veri gelince yeniden başlar).
      displayRef.current = targetRef.current;
      rotation.setValue(displayRef.current);
      const finalHeading = norm360(-displayRef.current);
      setHeading(finalHeading);
      applyAlignment(finalHeading);
      rafRef.current = null;
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [applyAlignment, rotation]);

  const startLoop = useCallback(() => {
    if (rafRef.current != null) return;
    lastFrameRef.current = Date.now();
    rafRef.current = requestAnimationFrame(tick);
  }, [tick]);

  // ── Sensör örneği (her kaynaktan gelen başlık buraya akar) ───────────────
  const onHeading = useCallback(
    (rawHeading: number, acc: number, isTrue: boolean) => {
      const h = norm360(rawHeading);

      if (acc !== accuracyRef.current) {
        accuracyRef.current = acc;
        setAccuracy(acc);
      }
      if (isTrue !== trueNorthRef.current) {
        trueNorthRef.current = isTrue;
        setUsingTrueNorth(isTrue);
      }

      if (!hasHeadingRef.current) {
        // İlk örnek: gösterimi doğrudan gerçek başlığa oturt (spin yok).
        hasHeadingRef.current = true;
        headingContRef.current = h;
        targetRef.current = -h;
        displayRef.current = -h;
        rotation.setValue(-h);
        setHasHeading(true);
        setHeading(h);
        applyAlignment(h);
        return;
      }

      // Başlığı sürekli eksene taşı (en kısa yol), hedefi güncelle, döngüyü dürt.
      headingContRef.current += shortestDiff(
        norm360(headingContRef.current),
        h,
      );
      targetRef.current = -headingContRef.current;
      startLoop();
    },
    [applyAlignment, rotation, startLoop],
  );

  // ── Sensör abonelikleri ──────────────────────────────────────────────────
  const startMagFallback = useCallback(() => {
    if (magSubRef.current) return;
    Magnetometer.setUpdateInterval(MAG_FALLBACK_INTERVAL_MS);
    magSubRef.current = Magnetometer.addListener((data) => {
      // Düz-model manyetik başlık (yedek): telefon yere paralelken doğru.
      const angle = norm360(360 - Math.atan2(data.x, data.y) * RAD2DEG);
      onHeading(angle, -1, false);
    });
  }, [onHeading]);

  const startSensors = useCallback(async () => {
    // Birincil: OS füzyonlu pusula (declination düzeltilmiş GERÇEK kuzey).
    try {
      const sub = await Location.watchHeadingAsync((data) => {
        const t = data.trueHeading;
        const useTrue = typeof t === "number" && t >= 0;
        const hv = useTrue ? t : data.magHeading;
        if (typeof hv !== "number" || Number.isNaN(hv)) return;
        onHeading(hv, data.accuracy ?? -1, useTrue);
      });
      if (!activeRef.current) {
        sub.remove();
        return;
      }
      headingSubRef.current = sub;
    } catch {
      // Konum izni yok / desteklenmiyor → manyetometre yedeğine düş.
      if (activeRef.current) startMagFallback();
    }
  }, [onHeading, startMagFallback]);

  const stopSensors = useCallback(() => {
    headingSubRef.current?.remove();
    headingSubRef.current = null;
    magSubRef.current?.remove();
    magSubRef.current = null;
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const recalibrate = useCallback(() => {
    // Bir sonraki örnekte gösterimi gerçek başlığa yeniden oturt (spin yok).
    hasHeadingRef.current = false;
    stopSensors();
    if (activeRef.current) startSensors();
  }, [startSensors, stopSensors]);

  // qiblaAngle değişince ref'leri tazele ve hizalamayı yeniden değerlendir.
  useEffect(() => {
    qiblaRef.current = qiblaAngle ?? 0;
    qiblaKnownRef.current = qiblaAngle != null;
    if (hasHeadingRef.current) {
      // Tek karelik döngü hizalamayı mevcut başlığa göre yeniden hesaplar.
      startLoop();
    }
  }, [qiblaAngle, startLoop]);

  // active değişince sensörleri başlat/durdur.
  useEffect(() => {
    activeRef.current = active;
    if (active) {
      startSensors();
    } else {
      stopSensors();
    }
    return stopSensors;
  }, [active, startSensors, stopSensors]);

  return {
    rotation,
    heading,
    isAligned,
    accuracy,
    hasHeading,
    usingTrueNorth,
    recalibrate,
  };
}
