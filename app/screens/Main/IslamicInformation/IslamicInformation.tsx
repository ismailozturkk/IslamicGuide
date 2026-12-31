import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import { useQuranAudioPlayer } from "@/context/QuranAudioPlayerContext";
import { BlurView } from "expo-blur";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import hanefi from "./json/hanefi.json";
import prayerSurahData from "./json/prayerSurah.json";
import specialPrayers from "./json/specialPrayers.json";

const { width: WIN_W } = Dimensions.get("window");
// Alt sayfa içerik genişliği (yatay padding 16 + 16 düşülür)
const SHEET_PAGE_W = WIN_W - 32;

// ─── Vakit meta (ikon + renk) ────────────────────────────
const VAKIT_META: Record<number, { family: string; name: string; color: string }> = {
  1: { family: "Feather", name: "sunrise", color: "#F59E0B" }, // Sabah
  2: { family: "MaterialCommunityIcons", name: "white-balance-sunny", color: "#FBBF24" }, // Öğle
  3: { family: "MaterialCommunityIcons", name: "weather-sunset", color: "#FB923C" }, // İkindi
  4: { family: "Feather", name: "sunset", color: "#F97316" }, // Akşam
  5: { family: "Ionicons", name: "moon", color: "#818CF8" }, // Yatsı
  6: { family: "FontAwesome5", name: "mosque", color: "#34D399" }, // Cuma
};

// ─── Özel namaz ikon/renk haritası ──────────────────────
const SPECIAL_META: Record<number, { icon: string; color: string }> = {
  1:  { icon: "star-outline",         color: "#81c784" }, // Kurban Bayramı
  2:  { icon: "star-outline",         color: "#f4c430" }, // Ramazan Bayramı
  3:  { icon: "moon-outline",         color: "#9575cd" }, // Teheccüd
  4:  { icon: "people-outline",       color: "#78909c" }, // Cenaze
  6:  { icon: "moon-outline",         color: "#7986cb" }, // Teravih
  7:  { icon: "heart-outline",        color: "#e57373" }, // Tövbe
  8:  { icon: "sync-outline",         color: "#26c6da" }, // Tesbih
  9:  { icon: "help-circle-outline",  color: "#ffa726" }, // İstihare
  10: { icon: "flag-outline",         color: "#66bb6a" }, // Hacet
  11: { icon: "home-outline",         color: "#42a5f5" }, // Tahiyyetü'l-Mescid
  12: { icon: "navigate-outline",     color: "#ff7043" }, // Yolculuk
  13: { icon: "water-outline",        color: "#29b6f6" }, // Abdest/Şükür
  14: { icon: "arrow-down-circle-outline", color: "#8d6e63" }, // Tilavet Secdesi
};

// ─── Namaz bölüm türüne göre renk (Farz / Sünnet / Vitir / Vacip) ─
const typeColor = (type: string, theme: any) => {
  const t = (type || "").toLocaleLowerCase("tr");
  if (t.includes("farz")) return theme.success;
  if (t.includes("vitir")) return theme.brand.purple;
  if (t.includes("vacip")) return theme.brand.gold;
  if (t.includes("sünnet") || t.includes("sunnet")) return theme.brand.cyan;
  return theme.accent;
};

const totalRekat = (details: any[]) =>
  details.reduce((sum, d) => sum + (d.rakahs?.length ?? 0), 0);

type PrayerSurahAudioRef = {
  suraIndex: number;
  ayahIndex: number;
};

const createAyahRange = (
  suraIndex: number,
  verseCount: number,
): PrayerSurahAudioRef[] =>
  Array.from({ length: verseCount }, (_, index) => ({
    suraIndex,
    ayahIndex: index + 1,
  }));

const PRAYER_SURAH_AUDIO_MAP: Record<string, PrayerSurahAudioRef[]> = {
  "1": createAyahRange(105, 5), // Fil
  "2": createAyahRange(106, 4), // Kureyş
  "3": createAyahRange(107, 7), // Maun
  "4": createAyahRange(108, 3), // Kevser
  "5": createAyahRange(109, 6), // Kafirun
  "6": createAyahRange(110, 3), // Nasr
  "7": createAyahRange(111, 5), // Tebbet
  "8": createAyahRange(112, 4), // İhlas
  "9": createAyahRange(113, 5), // Felak
  "10": createAyahRange(114, 6), // Nas
  "11": [{ suraIndex: 2, ayahIndex: 255 }], // Ayetel Kürsi
  "12": createAyahRange(103, 3), // Asr
  "13": createAyahRange(94, 8), // İnşirah
  "14": createAyahRange(95, 8), // Tin
  "15": createAyahRange(97, 5), // Kadir
};

// ─── Namaz Kartı (modern özet kart) ──────────────────────
const PrayerCard = ({
  title,
  icon,
  color,
  details,
  info,
  onPress,
  theme,
}: {
  title: string;
  icon: { family: string; name: string };
  color: string;
  details: any[];
  info?: string;
  onPress: () => void;
  theme: any;
}) => {
  const total = totalRekat(details);
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[styles.pCard, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}
    >
      <View style={[styles.pAccent, { backgroundColor: color }]} />
      <View style={styles.pHeader}>
        <View style={[styles.pIcon, { backgroundColor: color + "1f" }]}>
          <IconSymbol family={icon.family as any} name={icon.name as any} size={20} color={color} />
        </View>
        <View style={{ flex: 1, gap: 7 }}>
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.pTitle, { color: theme.text.level1 }]}>
            {title}
          </Text>
          <View style={styles.pPills}>
            {details.map((d, i) => {
              const c = typeColor(d.type, theme);
              return (
                <View key={i} style={[styles.pPill, { backgroundColor: c + "18" }]}>
                  <Text allowFontScaling={false} style={[styles.pPillText, { color: c }]}>
                    {d.type} · {d.rakahs.length}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
        <View style={styles.pRight}>
          <View style={[styles.pTotal, { backgroundColor: color + "18" }]}>
            <Text allowFontScaling={false} style={[styles.pTotalNum, { color }]}>{total}</Text>
            <Text allowFontScaling={false} style={[styles.pTotalLbl, { color: color + "cc" }]}>rekat</Text>
          </View>
          <IconSymbol family="Ionicons" name="chevron-forward" size={14} color={theme.text.level4} />
        </View>
      </View>
      {!!info && (
        <Text allowFontScaling={false} numberOfLines={2} style={[styles.pInfo, { color: theme.text.level4 }]}>
          {info}
        </Text>
      )}
    </TouchableOpacity>
  );
};

// ─── Namaz Detay Alt Sayfası (bottom sheet) ──────────────
const PrayerDetailSheet = ({
  item,
  icon,
  color,
  onClose,
  theme,
}: {
  item: any;
  icon: { family: string; name: string };
  color: string;
  onClose: () => void;
  theme: any;
}) => {
  const details: any[] = item.details ?? [];
  const [typeIdx, setTypeIdx] = useState(0);
  const [rakIdx, setRakIdx] = useState(0);
  const pagerRef = useRef<FlatList<any>>(null);
  const active = details[typeIdx] ?? details[0];
  const activeColor = typeColor(active?.type ?? "", theme);
  const total = totalRekat(details);
  const rakahs: any[] = active?.rakahs ?? [];

  const selectType = (i: number) => {
    setTypeIdx(i);
    setRakIdx(0);
    pagerRef.current?.scrollToOffset({ offset: 0, animated: false });
  };

  const goRak = (i: number) => {
    const clamped = Math.max(0, Math.min(rakahs.length - 1, i));
    setRakIdx(clamped);
    pagerRef.current?.scrollToOffset({ offset: clamped * SHEET_PAGE_W, animated: true });
  };

  return (
    <Modal visible transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1 }}>
        <BlurView tint="dark" intensity={55} style={StyleSheet.absoluteFill} />
        <TouchableOpacity activeOpacity={1} onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={styles.sheetWrap} pointerEvents="box-none">
          <View style={[styles.sheetTall, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}>
            <View style={[styles.sheetHandle, { backgroundColor: theme.ui.level4 }]} />

            {/* Başlık */}
            <View style={styles.sheetHeader}>
              <View style={[styles.sheetIcon, { backgroundColor: color + "1f" }]}>
                <IconSymbol family={icon.family as any} name={icon.name as any} size={20} color={color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text allowFontScaling={false} numberOfLines={1} style={[styles.sheetTitle, { color: theme.text.level1 }]}>
                  {item.title}
                </Text>
                <Text allowFontScaling={false} style={[styles.sheetSub, { color: theme.text.level4 }]}>
                  {total} rekat · {details.length} bölüm
                </Text>
              </View>
              <TouchableOpacity onPress={onClose} style={[styles.sheetClose, { backgroundColor: theme.ui.level3 }]} activeOpacity={0.75}>
                <IconSymbol family="Ionicons" name="close" size={18} color={theme.text.level3} />
              </TouchableOpacity>
            </View>

            {/* Bilgi callout */}
            {!!item.info && (
              <View style={[styles.infoCallout, { backgroundColor: color + "10", borderLeftColor: color, marginBottom: 12 }]}>
                <IconSymbol family="Ionicons" name="information-circle" size={16} color={color} />
                <Text allowFontScaling={false} style={[styles.infoCalloutText, { color: theme.text.level2 }]}>
                  {item.info}
                </Text>
              </View>
            )}

            {/* Bölüm sekmeleri (Sünnet / Farz / Vitir ...) */}
            {details.length > 1 && (
              <View style={[styles.typeTabs, { marginBottom: 12 }]}>
                {details.map((d, i) => {
                  const c = typeColor(d.type, theme);
                  const act = i === typeIdx;
                  return (
                    <TouchableOpacity
                      key={i}
                      onPress={() => selectType(i)}
                      activeOpacity={0.85}
                      style={[styles.typeTab, act ? { backgroundColor: c + "1f", borderColor: c + "88" } : { backgroundColor: theme.ui.level1, borderColor: theme.ui.level3 }]}
                    >
                      <Text allowFontScaling={false} numberOfLines={1} style={[styles.typeTabText, { color: act ? c : theme.text.level4 }]}>
                        {d.type}
                      </Text>
                      <View style={[styles.typeTabCount, { backgroundColor: act ? c : theme.ui.level3 }]}>
                        <Text allowFontScaling={false} style={[styles.typeTabCountText, { color: act ? theme.ui.level1 : theme.text.level4 }]}>
                          {d.rakahs.length}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* Yatay kaydırılabilir rekatlar */}
            <FlatList
              ref={pagerRef}
              data={rakahs}
              keyExtractor={(rk) => String(rk.rakah)}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              style={{ flex: 1 }}
              getItemLayout={(_, index) => ({ length: SHEET_PAGE_W, offset: SHEET_PAGE_W * index, index })}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / SHEET_PAGE_W);
                if (idx !== rakIdx) setRakIdx(idx);
              }}
              renderItem={({ item: rk }) => (
                <ScrollView
                  style={{ width: SHEET_PAGE_W }}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ paddingBottom: 14 }}
                >
                  <View style={[styles.rakahCard, { backgroundColor: theme.ui.level1, borderColor: theme.ui.level3 }]}>
                    <View style={styles.rakahHead}>
                      <View style={[styles.rakahBadge, { backgroundColor: activeColor }]}>
                        <Text allowFontScaling={false} style={[styles.rakahBadgeText, { color: theme.ui.level1 }]}>{rk.rakah}</Text>
                      </View>
                      <Text allowFontScaling={false} style={[styles.rakahTitle, { color: theme.text.level1 }]}>{rk.rakah}. Rekat</Text>
                      <View style={[styles.rakahTypeChip, { backgroundColor: activeColor + "18" }]}>
                        <Text allowFontScaling={false} style={[styles.rakahTypeChipText, { color: activeColor }]}>{active.type}</Text>
                      </View>
                    </View>

                    <View style={styles.stepsWrap}>
                      {rk.steps.map((s: string, i: number) => {
                        const isLast = i === rk.steps.length - 1;
                        return (
                          <View key={i} style={styles.stepLine}>
                            <View style={styles.stepRail}>
                              <View style={[styles.stepLineNum, { borderColor: activeColor + "66", backgroundColor: activeColor + "14" }]}>
                                <Text allowFontScaling={false} style={[styles.stepLineNumText, { color: activeColor }]}>{i + 1}</Text>
                              </View>
                              {!isLast && <View style={[styles.stepConn, { backgroundColor: activeColor + "33" }]} />}
                            </View>
                            <Text allowFontScaling={false} style={[styles.stepLineText, { color: theme.text.level2 }]}>{s}</Text>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                </ScrollView>
              )}
            />

            {/* Rekat gezinme (yatay) */}
            {rakahs.length > 1 && (
              <View style={[styles.rakNav, { borderTopColor: theme.ui.level3 }]}>
                <TouchableOpacity
                  onPress={() => goRak(rakIdx - 1)}
                  disabled={rakIdx === 0}
                  style={[styles.rakNavBtn, { backgroundColor: theme.ui.level3, opacity: rakIdx === 0 ? 0.4 : 1 }]}
                  activeOpacity={0.75}
                >
                  <IconSymbol family="Ionicons" name="chevron-back" size={16} color={activeColor} />
                </TouchableOpacity>

                <View style={styles.rakDots}>
                  {rakahs.map((_, i) => (
                    <View
                      key={i}
                      style={[
                        styles.rakDot,
                        i === rakIdx
                          ? { backgroundColor: activeColor, width: 18 }
                          : { backgroundColor: theme.ui.level4 },
                      ]}
                    />
                  ))}
                </View>

                <TouchableOpacity
                  onPress={() => goRak(rakIdx + 1)}
                  disabled={rakIdx === rakahs.length - 1}
                  style={[styles.rakNavBtn, { backgroundColor: theme.ui.level3, opacity: rakIdx === rakahs.length - 1 ? 0.4 : 1 }]}
                  activeOpacity={0.75}
                >
                  <IconSymbol family="Ionicons" name="chevron-forward" size={16} color={activeColor} />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

// ─── NamazContent ────────────────────────────────────────
const NamazContent = () => {
  const theme = useTheme();
  const [selectedTab, setSelectedTab] = useState(0);
  const [selected, setSelected] = useState<{
    item: any;
    icon: { family: string; name: string };
    color: string;
  } | null>(null);

  const vakitList = (hanefi.hanefi as any[]).map((item) => {
    const meta = VAKIT_META[item.id] ?? { family: "Ionicons", name: "ellipse", color: theme.success };
    return { item, icon: { family: meta.family, name: meta.name }, color: meta.color };
  });

  const ozelList = (specialPrayers as any[]).map((item) => {
    const meta = SPECIAL_META[item.id] ?? { icon: "ellipse", color: "#78909c" };
    return { item, icon: { family: "Ionicons", name: meta.icon }, color: meta.color };
  });

  const activeList = selectedTab === 0 ? vakitList : ozelList;

  return (
    <View style={{ flex: 1 }}>
      {/* Alt sekme: Vakit / Özel */}
      <View style={[styles.subTabRow, { backgroundColor: theme.ui.level2 }]}>
        {["Vakit Namazları", "Özel Namazlar"].map((lbl, i) => {
          const active = selectedTab === i;
          return (
            <TouchableOpacity
              key={i}
              onPress={() => setSelectedTab(i)}
              activeOpacity={0.85}
              style={[
                styles.subTab,
                active && { backgroundColor: theme.ui.level3, borderColor: theme.accent, borderWidth: 1 },
              ]}
            >
              <Text
                allowFontScaling={false}
                style={[styles.subTabText, { color: active ? theme.accent : theme.text.level4 }]}
              >
                {lbl}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        key={selectedTab}
        data={activeList}
        keyExtractor={(row) => String(row.item.id)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120, gap: 10 }}
        renderItem={({ item: row }) => (
          <PrayerCard
            title={row.item.title}
            icon={row.icon}
            color={row.color}
            details={row.item.details}
            info={row.item.info}
            onPress={() => setSelected(row)}
            theme={theme}
          />
        )}
      />

      {selected && (
        <PrayerDetailSheet
          key={`${selectedTab}-${selected.item.id}`}
          item={selected.item}
          icon={selected.icon}
          color={selected.color}
          onClose={() => setSelected(null)}
          theme={theme}
        />
      )}
    </View>
  );
};

// Arapça-Hint rakamlarını Latin rakamlara çevirir (٥ → 5)
const toLatinDigits = (s: string) =>
  s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

// Arapça metni ﴿N﴾ işaretlerine göre ayetlere böler
const splitAyahs = (arabic: string): { n: string; text: string }[] => {
  const out: { n: string; text: string }[] = [];
  const re = /([\s\S]*?)﴿\s*([^﴾]+?)\s*﴾/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(arabic)) !== null) {
    const text = m[1].trim();
    if (text) out.push({ n: toLatinDigits(m[2].trim()), text });
  }
  if (out.length === 0) out.push({ n: "1", text: arabic.trim() });
  return out;
};

// Sure rengi (id'ye göre döngüsel palet)
const sureColorFor = (id: string | number, theme: any) => {
  const palette = [
    theme.accent,
    theme.brand.gold,
    theme.brand.emerald,
    theme.brand.cyan,
    theme.brand.purple,
    theme.warning,
  ];
  const i = (Number(id) - 1) % palette.length;
  return palette[i < 0 ? 0 : i];
};

// ─── SurelerContent ──────────────────────────────────────
const SurelerContent = () => {
  const theme = useTheme();
  const {
    currentTrack,
    status: audioStatus,
    playAyah,
    closePlayer,
  } = useQuranAudioPlayer();
  const [selected, setSelected] = useState<any>(null);
  const [activeSureAudio, setActiveSureAudio] = useState<{
    itemId: string;
    position: number;
    refs: PrayerSurahAudioRef[];
  } | null>(null);
  const activeSureAudioRef = useRef<typeof activeSureAudio>(null);
  const selectedVerseCount = selected
    ? (selected.arabic.match(/﴿/g) || []).length || 1
    : 0;
  const selectedColor = selected ? sureColorFor(selected.id, theme) : theme.accent;
  const selectedAyahs = useMemo(
    () => (selected ? splitAyahs(selected.arabic) : []),
    [selected],
  );
  const playingSureId = activeSureAudio?.itemId ?? null;
  const audioPosition = activeSureAudio ? activeSureAudio.position + 1 : 0;
  const audioTotal = activeSureAudio?.refs.length ?? 0;

  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr");
    if (!q) return prayerSurahData as any[];
    return (prayerSurahData as any[]).filter((s) =>
      String(s.title).toLocaleLowerCase("tr").includes(q),
    );
  }, [query]);

  const copySure = async (item: any) => {
    try {
      await Clipboard.setStringAsync(`${item.title}\n\n${item.arabic}\n\n${item.content}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // sessizce geç
    }
  };

  useEffect(() => {
    activeSureAudioRef.current = activeSureAudio;
  }, [activeSureAudio]);

  useEffect(() => {
    return () => {
      if (activeSureAudioRef.current) {
        closePlayer().catch(() => {});
      }
    };
  }, [closePlayer]);

  useEffect(() => {
    if (!activeSureAudio || audioStatus !== "idle") return;

    const currentRef = activeSureAudio.refs[activeSureAudio.position];
    const isExpectedTrack =
      currentTrack?.source === "recitation" &&
      currentTrack.suraIndex === currentRef?.suraIndex &&
      currentTrack.ayahIndex === currentRef?.ayahIndex;

    if (!isExpectedTrack) return;

    const nextPosition = activeSureAudio.position + 1;
    const nextRef = activeSureAudio.refs[nextPosition];

    if (!nextRef) {
      setActiveSureAudio(null);
      return;
    }

    setActiveSureAudio((prev) =>
      prev?.itemId === activeSureAudio.itemId
        ? { ...prev, position: nextPosition }
        : prev,
    );
    playAyah({
      suraIndex: nextRef.suraIndex,
      ayahIndex: nextRef.ayahIndex,
      continuous: false,
    }).catch(() => setActiveSureAudio(null));
  }, [activeSureAudio, audioStatus, currentTrack, playAyah]);

  const stopSureAudio = async () => {
    setActiveSureAudio(null);
    await closePlayer().catch(() => {});
  };

  const toggleSureAudio = async (item: any) => {
    const itemId = String(item.id);

    if (playingSureId === itemId) {
      await stopSureAudio();
      return;
    }

    const refs = PRAYER_SURAH_AUDIO_MAP[itemId];
    if (!refs?.length) return;

    await closePlayer().catch(() => {});
    setActiveSureAudio({ itemId, refs, position: 0 });
    await playAyah({
      suraIndex: refs[0].suraIndex,
      ayahIndex: refs[0].ayahIndex,
      continuous: false,
    });
  };

  const closeSureModal = async () => {
    setSelected(null);
    await stopSureAudio();
  };

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 120, gap: 10 }}
        ListEmptyComponent={
          <View style={styles.sureEmpty}>
            <IconSymbol family="Ionicons" name="search-outline" size={26} color={theme.text.level5} />
            <Text allowFontScaling={false} style={[styles.sureEmptyText, { color: theme.text.level4 }]}>
              “{query}” ile eşleşen sure yok
            </Text>
          </View>
        }
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 2 }}>
            {/* Hero */}
            <View style={[styles.sureHero2, { backgroundColor: theme.accent + "12", borderColor: theme.accent + "30" }]}>
              <View style={[styles.sureHeroIcon, { backgroundColor: theme.accent + "1f" }]}>
                <IconSymbol family="MaterialCommunityIcons" name="book-open-variant" size={22} color={theme.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text allowFontScaling={false} style={[styles.sureHeroTitle, { color: theme.text.level1 }]}>
                  Namaz Sureleri
                </Text>
                <Text allowFontScaling={false} style={[styles.sureHeroSub, { color: theme.text.level3 }]}>
                  Kısa sureler, Ayetel Kürsi ve günlük dualar — Arapça, okunuş ve sesli dinleme.
                </Text>
              </View>
              <View style={[styles.sureCountBadge, { backgroundColor: theme.accent + "1f" }]}>
                <Text allowFontScaling={false} style={[styles.sureCountNum, { color: theme.accent }]}>{prayerSurahData.length}</Text>
                <Text allowFontScaling={false} style={[styles.sureCountLbl, { color: theme.accent + "cc" }]}>sure</Text>
              </View>
            </View>

            {/* Arama */}
            <View style={[styles.sureSearch, { backgroundColor: theme.ui.level2, borderColor: query ? theme.accent + "55" : theme.ui.level3 }]}>
              <IconSymbol family="Ionicons" name="search" size={16} color={query ? theme.accent : theme.text.level4} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Sure ara..."
                placeholderTextColor={theme.text.level5}
                style={[styles.sureSearchInput, { color: theme.text.level1 }]}
                returnKeyType="search"
              />
              {!!query && (
                <TouchableOpacity onPress={() => setQuery("")} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <IconSymbol family="Ionicons" name="close-circle" size={16} color={theme.text.level4} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const verseCount = (item.arabic.match(/﴿/g) || []).length || 1;
          const c = sureColorFor(item.id, theme);
          const playing = playingSureId === String(item.id);

          return (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setSelected(item)}
              style={[styles.sureCard, { backgroundColor: theme.ui.level2, borderColor: playing ? c + "55" : theme.ui.level3 }]}
            >
              <View style={[styles.sureAccent, { backgroundColor: c }]} />
              <View style={styles.sureCardTop}>
                <View style={[styles.sureNumBadge, { backgroundColor: c + "18" }]}>
                  <Text allowFontScaling={false} style={[styles.sureNum, { color: c }]}>{item.id}</Text>
                </View>
                <View style={styles.sureTitleBlock}>
                  <Text allowFontScaling={false} numberOfLines={1} style={[styles.sureTitle, { color: theme.text.level1 }]}>
                    {item.title}
                  </Text>
                  <View style={styles.sureMetaRow}>
                    <View style={[styles.sureMiniChip, { backgroundColor: c + "16" }]}>
                      <Text allowFontScaling={false} style={[styles.sureMiniChipText, { color: c }]}>{verseCount} ayet</Text>
                    </View>
                    {playing && (
                      <View style={[styles.sureMiniChip, { backgroundColor: theme.success + "1f", flexDirection: "row", alignItems: "center", gap: 4 }]}>
                        <IconSymbol family="Ionicons" name="musical-notes" size={9} color={theme.success} />
                        <Text allowFontScaling={false} style={[styles.sureMiniChipText, { color: theme.success }]}>
                          {audioTotal > 1 ? `${audioPosition}/${audioTotal}` : "çalıyor"}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
                <View style={styles.sureCardActions}>
                  <TouchableOpacity
                    activeOpacity={0.78}
                    onPress={(event) => {
                      event.stopPropagation?.();
                      toggleSureAudio(item);
                    }}
                    style={[styles.sureAudioButton, { backgroundColor: playing ? theme.success + "24" : c + "14" }]}
                  >
                    <IconSymbol
                      family="Ionicons"
                      name={playing ? "stop" : "play"}
                      size={15}
                      color={playing ? theme.success : c}
                    />
                  </TouchableOpacity>
                  <IconSymbol family="Ionicons" name="chevron-forward" size={16} color={theme.text.level4} />
                </View>
              </View>

              <Text allowFontScaling={false} style={[styles.sureArabicPreview, { color: c }]} numberOfLines={1}>
                {item.arabic}
              </Text>
              <Text allowFontScaling={false} style={[styles.sureLatin, { color: theme.text.level4 }]} numberOfLines={2}>
                {item.content}
              </Text>
            </TouchableOpacity>
          );
        }}
      />

      {/* Modal: Detay */}
      {selected && (
        <Modal visible transparent animationType="slide" statusBarTranslucent onRequestClose={closeSureModal}>
          <View style={{ flex: 1 }}>
            <BlurView tint="dark" intensity={55} style={StyleSheet.absoluteFill} />
            <TouchableOpacity activeOpacity={1} onPress={closeSureModal} style={StyleSheet.absoluteFill} />
            <View style={styles.sheetWrap} pointerEvents="box-none">
              <View style={[styles.sheet, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}>
                <View style={[styles.sheetHandle, { backgroundColor: theme.ui.level4 }]} />
                <View style={styles.sureModalHeader}>
                <View style={{ flex: 1 }}>
                  <Text allowFontScaling={false} numberOfLines={1} style={[styles.modalTitle, { color: theme.text.level1 }]}>
                    {selected.title}
                  </Text>
                  <Text allowFontScaling={false} style={[styles.sureModalSub, { color: theme.text.level4 }]}>
                    {selectedVerseCount} ayet · Arapça ve okunuş
                  </Text>
                </View>
                <View style={styles.sureModalActions}>
                  <TouchableOpacity
                    activeOpacity={0.78}
                    onPress={() => copySure(selected)}
                    style={[styles.sureModalIconBtn, { backgroundColor: copied ? theme.success + "24" : theme.ui.level3 }]}
                  >
                    <IconSymbol family="Ionicons" name={copied ? "checkmark" : "copy-outline"} size={17} color={copied ? theme.success : theme.text.level3} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={closeSureModal}
                    style={[styles.sureModalClose, { backgroundColor: theme.ui.level3 }]}
                  >
                    <IconSymbol family="Ionicons" name="close" size={18} color={theme.text.level3} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Sesli dinleme barı */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => toggleSureAudio(selected)}
                style={[
                  styles.sureAudioBar,
                  playingSureId === String(selected.id)
                    ? { backgroundColor: theme.success + "18", borderColor: theme.success + "55" }
                    : { backgroundColor: selectedColor + "14", borderColor: selectedColor + "33" },
                ]}
              >
                <View style={[styles.sureAudioBarIcon, { backgroundColor: playingSureId === String(selected.id) ? theme.success : selectedColor }]}>
                  <IconSymbol family="Ionicons" name={playingSureId === String(selected.id) ? "stop" : "play"} size={15} color={theme.ui.level1} />
                </View>
                <Text allowFontScaling={false} style={[styles.sureAudioBarText, { color: playingSureId === String(selected.id) ? theme.success : theme.text.level1 }]}>
                  {playingSureId === String(selected.id) ? "Durdur" : "Sesli Dinle"}
                </Text>
                {playingSureId === String(selected.id) && audioTotal > 1 && (
                  <View style={[styles.sureAudioProgress, { backgroundColor: theme.success + "22" }]}>
                    <Text allowFontScaling={false} style={[styles.sureAudioProgressText, { color: theme.success }]}>
                      {audioPosition}/{audioTotal} ayet
                    </Text>
                  </View>
                )}
              </TouchableOpacity>

              <ScrollView
                style={{ flexShrink: 1 }}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.sureModalScroll}
              >
                {/* Ayet ayet Arapça */}
                <View style={[styles.arabicBox, { backgroundColor: selectedColor + "10", borderColor: selectedColor + "33" }]}>
                  {selectedAyahs.map((a, i) => (
                    <View
                      key={i}
                      style={[
                        styles.ayahRow,
                        i !== selectedAyahs.length - 1 && { borderBottomWidth: 1, borderBottomColor: selectedColor + "1f" },
                      ]}
                    >
                      <View style={[styles.ayahNum, { backgroundColor: selectedColor + "22" }]}>
                        <Text allowFontScaling={false} style={[styles.ayahNumText, { color: selectedColor }]}>{a.n}</Text>
                      </View>
                      <Text allowFontScaling={false} style={[styles.ayahArabic, { color: theme.text.level1 }]}>{a.text}</Text>
                    </View>
                  ))}
                </View>

                {/* Okunuş */}
                <View style={[styles.sureReadingBox, { backgroundColor: theme.ui.level3, borderColor: theme.ui.level4 }]}>
                  <Text allowFontScaling={false} style={[styles.sureReadingLabel, { color: theme.success }]}>
                    OKUNUŞ
                  </Text>
                  <Text allowFontScaling={false} style={[styles.latinText, { color: theme.text.level2 }]}>
                    {selected.content}
                  </Text>
                </View>
              </ScrollView>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={closeSureModal}
                style={[styles.closeBtn, { backgroundColor: theme.accent }]}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.closeBtnText, { color: theme.ui.level1 }]}
                >
                  Kapat
                </Text>
              </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

// ─── Abdest verisi ───────────────────────────────────────
const ABDEST_DATA = [
  {
    id: "1",
    tur: "Namaz Abdesti (Vudu)",
    icon: "water-outline",
    iconFamily: "Ionicons",
    color: "#4fc3f7",
    aciklama:
      "Belirli azaları usulüne uygun olarak yıkamak ve bazılarını meshetmekten ibaret olan manevi temizliktir.",
    niyet: "Niyet ettim Allah rızası için abdest almaya.",
    adimlar: [
      "Eûzü-Besmele çekilir ve eller bileklere kadar 3 kez yıkanır.",
      "Sağ el ile ağza 3 kez su verilip çalkalanır (Mazmaza).",
      "Sağ el ile burna 3 kez su çekilir, sol el ile temizlenir (İstinşak).",
      "Yüzün tamamı (alın çatısından çene altına kadar) 3 kez yıkanır.",
      "Önce sağ, sonra sol kol dirseklerle beraber 3 kez yıkanır.",
      "Sağ el ıslatılarak başın dörtte biri meshedilir.",
      "Kulaklar ve boyun uygun parmaklarla meshedilir.",
      "Önce sağ, sonra sol ayak topuklarla beraber yıkanır.",
    ],
    ozellikler: [
      "Su israfından kaçınmak sünnetir.",
      "Abdest sırasında Kıble'ye dönmek faziletlidir.",
      "Sonunda Kelime-i Şehadet getirmek tavsiye edilir.",
    ],
  },
  {
    id: "2",
    tur: "Gusül Abdesti (Boy Abdesti)",
    icon: "body-outline",
    iconFamily: "Ionicons",
    color: "#81c784",
    aciklama: "Tüm vücudun iğne ucu kadar kuru yer kalmadan yıkanmasıdır.",
    niyet: "Niyet ettim Allah rızası için gusül abdesti almaya.",
    adimlar: [
      "Eller yıkanır ve vücutta varsa kirlilikler temizlenir.",
      "Ağza bolca su verilip boğaza kadar çalkalanır (3 kez).",
      "Burna geniz sızlayacak şekilde su çekilip temizlenir (3 kez).",
      "Önce başa, sonra sağ ve sol omuza su dökülerek tüm vücut yıkanır.",
      "Suyun ulaşmadığı hiçbir nokta kalmamalıdır.",
    ],
    ozellikler: [
      "Cuma ve Bayram namazları öncesi gusül almak sünnettir.",
      "Gusül alırken konuşmamak ve avret yerlerini örtmek edeptendir.",
    ],
  },
  {
    id: "3",
    tur: "Teyemmüm",
    icon: "leaf-outline",
    iconFamily: "Ionicons",
    color: "#ffb74d",
    aciklama:
      "Su bulunmadığında veya kullanılamadığında toprakla yapılan sembolik temizliktir.",
    niyet: "Niyet ettim Allah rızası için teyemmüm almaya.",
    adimlar: [
      "Eller temiz toprağa veya toprak cinsinden bir maddeye vurulur.",
      "Avuç içleriyle yüzün tamamı bir kez meshedilir.",
      "Eller tekrar toprağa vurulur ve fazla toz silkelenir.",
      "Sol el ile sağ kol, sağ el ile sol kol dirseklere kadar meshedilir.",
    ],
    ozellikler: [
      "İslam'ın kolaylık dini olduğunun en büyük kanıtıdır.",
      "Su bulunduğu anda teyemmüm bozulur.",
    ],
  },
];

// ─── AbdestContent ───────────────────────────────────────
const ABDEST_SHORT: Record<string, string> = { "1": "Abdest", "2": "Gusül", "3": "Teyemmüm" };

const AbdestContent = () => {
  const theme = useTheme();
  const [activeIdx, setActiveIdx] = useState(0);
  const item = ABDEST_DATA[activeIdx];
  const color = item.color;

  return (
    <View style={{ flex: 1 }}>
      {/* Tür seçici */}
      <View style={[styles.abdestSeg, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}>
        {ABDEST_DATA.map((d, i) => {
          const active = i === activeIdx;
          return (
            <TouchableOpacity
              key={d.id}
              onPress={() => setActiveIdx(i)}
              activeOpacity={0.85}
              style={[styles.abdestSegBtn, active && { backgroundColor: d.color + "1f", borderColor: d.color + "66" }]}
            >
              <IconSymbol family={d.iconFamily as any} name={d.icon as any} size={15} color={active ? d.color : theme.text.level4} />
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.abdestSegText, { color: active ? d.color : theme.text.level4, fontWeight: active ? "800" : "600" }]}>
                {ABDEST_SHORT[d.id]}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 12, paddingBottom: 120, gap: 14 }}>
        {/* Hero */}
        <View style={[styles.abdestHero, { backgroundColor: color + "12", borderColor: color + "30" }]}>
          <View style={[styles.abdestHeroIcon, { backgroundColor: color + "1f" }]}>
            <IconSymbol family={item.iconFamily as any} name={item.icon as any} size={26} color={color} />
          </View>
          <View style={{ flex: 1 }}>
            <Text allowFontScaling={false} style={[styles.abdestHeroTitle, { color: theme.text.level1 }]}>{item.tur}</Text>
            <Text allowFontScaling={false} style={[styles.abdestHeroDesc, { color: theme.text.level3 }]}>{item.aciklama}</Text>
            <View style={styles.abdestHeroChips}>
              <View style={[styles.abdestHeroChip, { backgroundColor: color + "1a" }]}>
                <Text allowFontScaling={false} style={[styles.abdestHeroChipText, { color }]}>{item.adimlar.length} adım</Text>
              </View>
              <View style={[styles.abdestHeroChip, { backgroundColor: color + "1a" }]}>
                <Text allowFontScaling={false} style={[styles.abdestHeroChipText, { color }]}>{item.ozellikler.length} bilgi</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Niyet */}
        <View style={[styles.abdestNiyet, { backgroundColor: color + "10", borderLeftColor: color }]}>
          <View style={styles.abdestNiyetHead}>
            <IconSymbol family="FontAwesome6" name="hands-praying" size={12} color={color} />
            <Text allowFontScaling={false} style={[styles.abdestNiyetLabel, { color }]}>NİYET</Text>
          </View>
          <Text allowFontScaling={false} style={[styles.abdestNiyetText, { color: theme.text.level2 }]}>{`"${item.niyet}"`}</Text>
        </View>

        {/* Adımlar */}
        <View style={styles.abdestSection}>
          <View style={styles.abdestSecHead}>
            <View style={[styles.abdestSecBar, { backgroundColor: color }]} />
            <Text allowFontScaling={false} style={[styles.abdestSecTitle, { color: theme.text.level2 }]}>ADIMLAR</Text>
            <View style={[styles.abdestSecCount, { backgroundColor: color + "1a" }]}>
              <Text allowFontScaling={false} style={[styles.abdestSecCountText, { color }]}>{item.adimlar.length}</Text>
            </View>
          </View>
          <View style={[styles.abdestStepsCard, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}>
            {item.adimlar.map((step, idx) => {
              const last = idx === item.adimlar.length - 1;
              return (
                <View key={idx} style={styles.stepLine}>
                  <View style={styles.stepRail}>
                    <View style={[styles.stepLineNum, { borderColor: color + "66", backgroundColor: color + "14" }]}>
                      <Text allowFontScaling={false} style={[styles.stepLineNumText, { color }]}>{idx + 1}</Text>
                    </View>
                    {!last && <View style={[styles.stepConn, { backgroundColor: color + "33" }]} />}
                  </View>
                  <Text allowFontScaling={false} style={[styles.stepLineText, { color: theme.text.level2 }]}>{step}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Bilgi & incelikler */}
        <View style={styles.abdestSection}>
          <View style={styles.abdestSecHead}>
            <View style={[styles.abdestSecBar, { backgroundColor: color }]} />
            <Text allowFontScaling={false} style={[styles.abdestSecTitle, { color: theme.text.level2 }]}>BİLGİ & İNCELİKLER</Text>
          </View>
          <View style={{ gap: 8 }}>
            {item.ozellikler.map((f, idx) => (
              <View key={idx} style={[styles.abdestInfoRow, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}>
                <IconSymbol family="Ionicons" name="checkmark-circle" size={16} color={color} />
                <Text allowFontScaling={false} style={[styles.abdestInfoText, { color: theme.text.level3 }]}>{f}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

// ─── Ana Ekran ───────────────────────────────────────────
const CATEGORIES = [
  { label: "Namaz", icon: "pray", family: "FontAwesome5" },
  {
    label: "Sureler",
    icon: "book-open-variant",
    family: "MaterialCommunityIcons",
  },
  { label: "Abdest", icon: "water-outline", family: "Ionicons" },
];

const IslamicInformation = () => {
  const theme = useTheme();
  const [category, setCategory] = useState(0);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={router.back} style={styles.backBtn}>
          <IconSymbol
            family="MaterialCommunityIcons"
            name="keyboard-backspace"
            size={24}
            color={theme.text.level3}
          />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text
            allowFontScaling={false}
            style={[styles.headerTitle, { color: theme.text.level1 }]}
          >
            İslami Bilgiler
          </Text>
          <Text
            allowFontScaling={false}
            style={[styles.headerSub, { color: theme.text.level5 }]}
          >
            Namaz · Sure · Abdest
          </Text>
        </View>
        <IconSymbol
          family="FontAwesome5"
          name="graduation-cap"
          size={22}
          color={theme.accent}
        />
      </View>

      {/* Kategori sekmeler */}
      <View style={[styles.catRow, { backgroundColor: theme.ui.level2 }]}>
        {CATEGORIES.map((c, i) => {
          const active = category === i;
          return (
            <TouchableOpacity
              key={i}
              onPress={() => setCategory(i)}
              style={[
                styles.catBtn,
                active && { backgroundColor: theme.ui.level3 },
              ]}
              activeOpacity={0.8}
            >
              <IconSymbol
                family={c.family as any}
                name={c.icon as any}
                size={16}
                color={active ? theme.accent : theme.text.level4}
              />
              <Text
                allowFontScaling={false}
                style={[
                  styles.catLabel,
                  {
                    color: active ? theme.accent : theme.text.level4,
                    fontWeight: active ? "700" : "500",
                  },
                ]}
              >
                {c.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* İçerik */}
      <View style={{ flex: 1, paddingHorizontal: 14, paddingTop: 10 }}>
        {category === 0 && <NamazContent />}
        {category === 1 && <SurelerContent />}
        {category === 2 && <AbdestContent />}
      </View>
    </SafeAreaView>
  );
};

export default IslamicInformation;

const styles = StyleSheet.create({
  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: "700" },
  headerSub: { fontSize: 11, marginTop: 1 },

  // Kategori sekmesi
  catRow: {
    flexDirection: "row",
    marginHorizontal: 14,
    borderRadius: 14,
    padding: 4,
    gap: 4,
    marginBottom: 4,
  },
  catBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  catLabel: { fontSize: 13 },

  // Alt sekme (Namaz)
  subTabRow: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 3,
    gap: 3,
    marginBottom: 10,
  },
  subTab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 7,
    borderRadius: 9,
  },
  subTabText: { fontSize: 12, fontWeight: "600" },

  // Namaz kartı
  namazCard: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  namazCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 13,
    gap: 10,
  },
  namazIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  namazTitle: { flex: 1, fontSize: 15, fontWeight: "600" },
  namazDetails: { paddingHorizontal: 12, paddingBottom: 12, gap: 10 },
  detailBlock: { borderRadius: 12, borderWidth: 1, overflow: "hidden" },
  detailHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  detailType: { fontSize: 13, fontWeight: "700" },
  detailRakatCount: { fontSize: 11, fontWeight: "500" },
  rakatWrap: { paddingHorizontal: 10, paddingVertical: 8, gap: 5 },
  rakatBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    marginBottom: 4,
  },
  rakatBadgeText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  stepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 8,
    borderRadius: 8,
  },
  stepDot: { width: 6, height: 6, borderRadius: 3, marginTop: 6 },
  stepText: { flex: 1, fontSize: 13, lineHeight: 19 },

  // Modern namaz kartı
  pCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden", padding: 13, paddingLeft: 16, gap: 8 },
  pAccent: { position: "absolute", left: 0, top: 0, bottom: 0, width: 4 },
  pHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  pIcon: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  pTitle: { fontSize: 15, fontWeight: "800" },
  pPills: { flexDirection: "row", flexWrap: "wrap", gap: 5 },
  pPill: { borderRadius: 7, paddingHorizontal: 7, paddingVertical: 3 },
  pPillText: { fontSize: 10, fontWeight: "700" },
  pRight: { flexDirection: "row", alignItems: "center", gap: 6 },
  pTotal: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  pTotalNum: { fontSize: 16, fontWeight: "900", lineHeight: 18 },
  pTotalLbl: { fontSize: 8, fontWeight: "700" },
  pInfo: { fontSize: 11.5, lineHeight: 16 },

  // Namaz detay alt sayfası
  sheetWrap: { flex: 1, justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 16, maxHeight: "90%" },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 12 },
  sheetHeader: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 },
  sheetIcon: { width: 44, height: 44, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  sheetTitle: { fontSize: 17, fontWeight: "800" },
  sheetSub: { fontSize: 11.5, fontWeight: "600", marginTop: 2 },
  sheetClose: { width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  sheetScroll: { paddingBottom: 10, gap: 12 },
  sheetTall: { borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 16, height: "88%" },
  rakNav: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 12, marginTop: 4, borderTopWidth: 1 },
  rakNavBtn: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  rakDots: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  rakDot: { width: 7, height: 7, borderRadius: 4 },

  infoCallout: { flexDirection: "row", gap: 9, borderLeftWidth: 3, borderRadius: 12, padding: 12 },
  infoCalloutText: { flex: 1, fontSize: 12.5, lineHeight: 19 },

  typeTabs: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  typeTab: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 11, borderWidth: 1, paddingHorizontal: 11, paddingVertical: 7 },
  typeTabText: { fontSize: 12.5, fontWeight: "800", maxWidth: 120 },
  typeTabCount: { minWidth: 18, height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center", paddingHorizontal: 5 },
  typeTabCountText: { fontSize: 10, fontWeight: "900" },

  rakahCard: { borderRadius: 14, borderWidth: 1, padding: 13, gap: 10 },
  rakahHead: { flexDirection: "row", alignItems: "center", gap: 9 },
  rakahBadge: { width: 26, height: 26, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  rakahBadgeText: { fontSize: 13, fontWeight: "900" },
  rakahTitle: { fontSize: 14, fontWeight: "800", flex: 1 },
  rakahTypeChip: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  rakahTypeChipText: { fontSize: 10, fontWeight: "800" },

  stepsWrap: { gap: 0 },
  stepLine: { flexDirection: "row", gap: 10 },
  stepRail: { width: 22, alignItems: "center" },
  stepLineNum: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  stepLineNumText: { fontSize: 10.5, fontWeight: "900" },
  stepConn: { width: 2, flex: 1, minHeight: 8, marginVertical: 1 },
  stepLineText: { flex: 1, fontSize: 13, lineHeight: 20, paddingBottom: 12 },

  // Sure — modern hero + arama
  sureHero2: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 18, borderWidth: 1, padding: 14 },
  sureCountBadge: { borderRadius: 13, paddingHorizontal: 12, paddingVertical: 6, alignItems: "center" },
  sureCountNum: { fontSize: 18, fontWeight: "900", lineHeight: 20 },
  sureCountLbl: { fontSize: 9, fontWeight: "800" },
  sureSearch: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 14, borderWidth: 1, paddingHorizontal: 12, height: 44 },
  sureSearchInput: { flex: 1, fontSize: 14, fontWeight: "600", padding: 0 },
  sureEmpty: { alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 50 },
  sureEmptyText: { fontSize: 13, fontWeight: "600" },
  sureAccent: { position: "absolute", left: 0, top: 0, bottom: 0, width: 4 },

  // Sure — sesli dinleme barı (modal)
  sureAudioBar: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 14, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 9, marginBottom: 12 },
  sureAudioBarIcon: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  sureAudioBarText: { fontSize: 14, fontWeight: "800", flex: 1 },
  sureAudioProgress: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  sureAudioProgressText: { fontSize: 11, fontWeight: "800" },
  sureModalIconBtn: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },

  // Sure — ayet satırı (modal)
  ayahRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11 },
  ayahNum: { minWidth: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", paddingHorizontal: 5 },
  ayahNumText: { fontSize: 11, fontWeight: "800" },
  ayahArabic: { flex: 1, fontSize: 21, lineHeight: 38, textAlign: "right", writingDirection: "rtl" },

  // Sure kart
  sureHero: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 2,
    gap: 12,
  },
  sureHeroTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  sureHeroIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  sureHeroTitle: {
    fontSize: 17,
    fontWeight: "800",
  },
  sureHeroSub: {
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
    lineHeight: 17,
  },
  sureMetricRow: {
    flexDirection: "row",
    gap: 8,
  },
  sureMetric: {
    flex: 1,
    minHeight: 54,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
    justifyContent: "center",
  },
  sureMetricValue: {
    fontSize: 14,
    fontWeight: "900",
  },
  sureMetricLabel: {
    fontSize: 10,
    fontWeight: "700",
    marginTop: 2,
  },
  sureCard: {
    padding: 13,
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
    overflow: "hidden",
  },
  sureCardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sureNumBadge: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  sureNum: { fontSize: 14, fontWeight: "900" },
  sureTitleBlock: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  sureTitle: { fontSize: 15, fontWeight: "800" },
  sureMetaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  sureMiniChip: {
    minHeight: 22,
    borderRadius: 8,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  sureMiniChipText: {
    fontSize: 10,
    fontWeight: "800",
  },
  sureCardActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sureAudioButton: {
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  sureOpenButton: {
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  sureArabicPreview: {
    fontSize: 18,
    lineHeight: 28,
    textAlign: "right",
    fontWeight: "700",
  },
  sureLatin: { fontSize: 12, lineHeight: 17, fontWeight: "600" },

  // Modal
  modalContent: {
    flex: 1,
    justifyContent: "flex-end",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  modalInner: {
    width: "100%",
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  sureModalInner: {
    width: "100%",
    maxHeight: "86%",
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  sureModalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  sureModalActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sureModalAudio: {
    height: 36,
    borderRadius: 12,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  sureModalAudioText: {
    fontSize: 12,
    fontWeight: "900",
  },
  sureModalSub: {
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3,
  },
  sureModalClose: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  sureModalScroll: {
    gap: 12,
    paddingBottom: 2,
  },
  modalTitle: { fontSize: 20, fontWeight: "900" },
  arabicBox: { borderRadius: 16, borderWidth: 1, padding: 16 },
  arabicText: { fontSize: 22, textAlign: "right", lineHeight: 40 },
  sureReadingBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  sureReadingLabel: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  latinText: {
    fontSize: 14,
    lineHeight: 23,
    textAlign: "left",
    fontStyle: "italic",
  },
  closeBtn: {
    minHeight: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
  },
  closeBtnText: { fontSize: 14, fontWeight: "900" },

  // Abdest — modern (segmented + step-rail)
  abdestSeg: { flexDirection: "row", padding: 4, borderRadius: 14, borderWidth: 1, gap: 4 },
  abdestSegBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 9, borderRadius: 11, borderWidth: 1, borderColor: "transparent" },
  abdestSegText: { fontSize: 12.5 },
  abdestHero: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 18, borderWidth: 1, padding: 14 },
  abdestHeroIcon: { width: 52, height: 52, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  abdestHeroTitle: { fontSize: 16, fontWeight: "800", letterSpacing: 0.2 },
  abdestHeroDesc: { fontSize: 12, lineHeight: 17, marginTop: 3 },
  abdestHeroChips: { flexDirection: "row", gap: 6, marginTop: 8 },
  abdestHeroChip: { borderRadius: 8, paddingHorizontal: 9, paddingVertical: 4 },
  abdestHeroChipText: { fontSize: 10.5, fontWeight: "800" },
  abdestNiyet: { borderRadius: 14, borderLeftWidth: 3, padding: 13, gap: 6 },
  abdestNiyetHead: { flexDirection: "row", alignItems: "center", gap: 6 },
  abdestNiyetLabel: { fontSize: 10, fontWeight: "900", letterSpacing: 0.8 },
  abdestNiyetText: { fontSize: 13.5, lineHeight: 20, fontStyle: "italic", fontWeight: "500" },
  abdestSection: { gap: 10 },
  abdestSecHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  abdestSecBar: { width: 4, height: 15, borderRadius: 2 },
  abdestSecTitle: { fontSize: 13, fontWeight: "800", letterSpacing: 0.2, flex: 1 },
  abdestSecCount: { minWidth: 22, height: 22, borderRadius: 8, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  abdestSecCountText: { fontSize: 11, fontWeight: "900" },
  abdestStepsCard: { borderRadius: 14, borderWidth: 1, padding: 14 },
  abdestInfoRow: { flexDirection: "row", alignItems: "flex-start", gap: 9, borderRadius: 12, borderWidth: 1, padding: 11 },
  abdestInfoText: { flex: 1, fontSize: 13, lineHeight: 19, fontWeight: "500" },

  // Abdest (eski)
  abdestCard: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  abdestHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 13,
    gap: 10,
  },
  abdestIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  abdestTitle: { flex: 1, fontSize: 15, fontWeight: "600" },
  abdestBody: { paddingHorizontal: 14, paddingBottom: 14, gap: 10 },
  abdestAciklama: { fontSize: 13, lineHeight: 20 },
  niyetBox: { borderLeftWidth: 3, borderRadius: 10, padding: 10, gap: 4 },
  niyetLabel: { fontSize: 10, fontWeight: "700", letterSpacing: 0.8 },
  niyetText: { fontSize: 13, lineHeight: 19, fontStyle: "italic" },
  sectionLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: -4,
  },
  stepNum: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  stepNumText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  featureRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  featureText: { flex: 1, fontSize: 13, lineHeight: 19 },

  // Boş
  emptyPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    marginTop: 60,
  },
  emptyText: { fontSize: 14 },
});
