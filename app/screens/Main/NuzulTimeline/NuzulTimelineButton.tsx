import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import nuzulData from "@/json/nuzul_Timeline/nuzulTimeline.json";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { NUZUL_STORAGE_KEY } from "@/constants/nuzul";

const shortName = (name: string) => name.replace(/\s*Suresi$/i, "").trim();

/* Mini yol haritası öğeleri: 1 … (kayıtlı±2) … 114 */
type RoadItem = { type: "node" | "gap" | "conn"; n?: number; key: string };
const buildRoadItems = (saved: number, total: number): RoadItem[] => {
  const set = new Set<number>([1, total]);
  for (let n = saved - 2; n <= saved + 2; n++) if (n >= 1 && n <= total) set.add(n);
  const sorted = [...set].sort((a, b) => a - b);
  const items: RoadItem[] = [];
  sorted.forEach((n, i) => {
    if (i > 0) {
      const prev = sorted[i - 1];
      items.push(n - prev > 1 ? { type: "gap", key: `g${n}` } : { type: "conn", key: `c${n}` });
    }
    items.push({ type: "node", n, key: `n${n}` });
  });
  return items;
};

const NuzulTimelineButton: React.FC = () => {
  const theme = useTheme();
  const accent = theme.brand.gold;

  const total = (nuzulData as any[]).length;

  const [savedIndex, setSavedIndex] = useState(0);
  const [hasSaved, setHasSaved] = useState(false);

  /* Ana ekrana her dönüşte kayıtlı konumu tazele */
  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        try {
          const saved = await AsyncStorage.getItem(NUZUL_STORAGE_KEY);
          if (!active) return;
          if (saved != null) {
            const idx = Math.max(0, Math.min(total - 1, parseInt(saved, 10) || 0));
            setSavedIndex(idx);
            setHasSaved(true);
          } else {
            setSavedIndex(0);
            setHasSaved(false);
          }
        } catch {
          // sessizce geç
        }
      })();
      return () => {
        active = false;
      };
    }, [total]),
  );

  const savedOrder = savedIndex + 1;
  const savedSurah = shortName((nuzulData as any[])[savedIndex]?.surahName ?? "");
  const roadItems = buildRoadItems(savedOrder, total);

  /* Basma animasyonu */
  const scale = useRef(new Animated.Value(1)).current;
  const onPressIn = () =>
    Animated.spring(scale, { toValue: 0.96, useNativeDriver: true, speed: 40, bounciness: 4 }).start();
  const onPressOut = () =>
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 6 }).start();

  /* Parlama (glow) animasyonu */
  const glow = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 1500, useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0.4, duration: 1500, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [glow]);

  return (
    <View style={{ width: "100%", paddingHorizontal: 15 }}>
      <Pressable
        onPress={() => router.push("../screens/Main/NuzulTimeline/NuzulTimeline")}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
      >
        <Animated.View
          style={[
            styles.card,
            { backgroundColor: theme.ui.level2, borderColor: accent + "38", transform: [{ scale }] },
          ]}
        >
          {/* Arka plan parıltısı */}
          <Animated.View
            pointerEvents="none"
            style={[styles.glow, { backgroundColor: accent + "20", opacity: glow }]}
          />

          {/* Üst satır: ikon + başlık + ok */}
          <View style={styles.topRow}>
            <View style={[styles.iconBadge, { backgroundColor: accent + "1c", borderColor: accent + "40" }]}>
              <IconSymbol family="FontAwesome6" name="book-quran" size={20} color={accent} />
            </View>

            <View style={{ flex: 1 }}>
              <View style={styles.titleRow}>
                <Text allowFontScaling={false} style={[styles.title, { color: theme.text.level1 }]}>
                  Nüzul Sırası
                </Text>
                <View style={[styles.livePill, { backgroundColor: accent + "1f" }]}>
                  <Animated.View style={[styles.liveDot, { backgroundColor: accent, opacity: glow }]} />
                  <Text allowFontScaling={false} style={[styles.liveText, { color: accent }]}>
                    İnteraktif
                  </Text>
                </View>
              </View>
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.subtitle, { color: theme.text.level4 }]}>
                Tüm Kur’an’ın iniş sırası · {total} sure
              </Text>
            </View>

            <IconSymbol family="Ionicons" name="chevron-forward" size={16} color={theme.text.level5} />
          </View>

          {/* Mini yol haritası: 1 … kayıtlı±2 … son, kayıtlı ortada vurgulu */}
          <View style={styles.mini}>
            {roadItems.map((it) => {
              if (it.type === "gap") {
                return <View key={it.key} style={[styles.miniGap, { backgroundColor: accent + "33" }]} />;
              }
              if (it.type === "conn") {
                return <View key={it.key} style={[styles.miniConn, { backgroundColor: accent + "55" }]} />;
              }
              const isSaved = it.n === savedOrder;
              return (
                <View
                  key={it.key}
                  style={[
                    styles.miniNode,
                    isSaved
                      ? styles.miniNodeSaved
                      : null,
                    isSaved
                      ? { backgroundColor: accent, borderColor: accent }
                      : { backgroundColor: theme.ui.level3, borderColor: accent + "40" },
                  ]}
                >
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.miniNodeText,
                      { color: isSaved ? theme.ui.level1 : theme.text.level3, fontSize: isSaved ? 11 : 9.5 },
                    ]}
                  >
                    {it.n}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* Kaldığın yer teaser */}
          <View style={styles.teaserRow}>
            <IconSymbol family="Ionicons" name={hasSaved ? "bookmark" : "sparkles"} size={11} color={accent} />
            {hasSaved ? (
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.teaserText, { color: theme.text.level3 }]}>
                Kaldığın yer: <Text style={{ color: theme.text.level2, fontWeight: "700" }}>{savedSurah}</Text>
                {"  ·  "}
                <Text style={{ color: accent, fontWeight: "800" }}>{savedOrder}. sure</Text>
              </Text>
            ) : (
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.teaserText, { color: theme.text.level3 }]}>
                Başlamak için dokun · İlk vahiy: <Text style={{ color: theme.text.level2, fontWeight: "700" }}>{savedSurah}</Text>
              </Text>
            )}
          </View>
        </Animated.View>
      </Pressable>
    </View>
  );
};

export default NuzulTimelineButton;

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    gap: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  glow: { position: "absolute", width: 150, height: 150, borderRadius: 75, top: -54, right: -36 },

  topRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconBadge: { width: 44, height: 44, borderRadius: 13, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 16, fontWeight: "800", letterSpacing: 0.2 },
  livePill: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2 },
  liveDot: { width: 5, height: 5, borderRadius: 2.5 },
  liveText: { fontSize: 9, fontWeight: "800", letterSpacing: 0.2 },
  subtitle: { fontSize: 11.5, fontWeight: "600", marginTop: 2 },

  mini: { flexDirection: "row", alignItems: "center", minHeight: 32 },
  miniNode: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  miniNodeSaved: { width: 30, height: 30, borderRadius: 15, borderWidth: 2 },
  miniNodeText: { fontWeight: "900" },
  miniConn: { flex: 1, height: 2.5, borderRadius: 2 },
  miniGap: { flex: 2, height: 2.5, borderRadius: 2 },

  teaserRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  teaserText: { fontSize: 12, fontWeight: "500", flex: 1 },
});
