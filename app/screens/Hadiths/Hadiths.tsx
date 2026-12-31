import { useTheme } from "@/hooks/useTheme";
import { useSettings } from "@/context/SettingsContext";
import { useHaptics } from "@/hooks/useHaptics";
import IconSymbol from "@/components/IconSymbol";
import AssistantSheet, { HadithInfo } from "@/components/AssistantSheet";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useUserContent } from "../../../context/UserContentContext";
import dailyHadiths from "./json/dailyHadiths.json";

const Hadiths = () => {
  const theme = useTheme();
  const { settingsState: settings } = useSettings();
  const { triggerHaptic } = useHaptics();
  const { favorites, setFavorites } = useUserContent();
  const selectionHadiths = settings.selectionHadiths;

  // ── Navigasyon (rastgele mod) ──
  const goPrev = () => {
    triggerHaptic();
    setCurrentId((id) => (id <= 1 ? dailyHadiths.length : id - 1));
  };
  const goNext = () => {
    triggerHaptic();
    setCurrentId((id) => (id >= dailyHadiths.length ? 1 : id + 1));
  };
  const goRandom = () => {
    triggerHaptic();
    setCurrentId(Math.floor(Math.random() * dailyHadiths.length) + 1);
  };

  const getDayOfYear = () => {
    const now = new Date();
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((today - Date.UTC(now.getFullYear(), 0, 0)) / 86_400_000);
  };

  const dayOfYear = getDayOfYear();
  const [currentId, setCurrentId] = useState(dayOfYear);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiHadith, setAiHadith] = useState<HadithInfo | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const parts = [
      hadith?.hadith_text ? `"${hadith.hadith_text}"` : "",
      hadith?.source ? `Kaynak: ${hadith.source}` : "",
      hadith?.rumor ? `Rivayet: ${hadith.rumor}` : "",
      hadith?.explanation ? `\n${hadith.explanation}` : "",
    ].filter(Boolean);
    const textToCopy = parts.join("\n");
    if (!textToCopy) return;
    try {
      await Clipboard.setStringAsync(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Kopyalama hatası:", error);
    }
  };

  const handleOpenList = () => {
    router.push({
      pathname: "/screens/Hadiths/HadithList",
      params: { targetId: String(hadith?.id ?? currentId) },
    });
  };

  const isHadithFavorited = (hadithId: number | undefined) =>
    favorites.some(
      (f) => f.item_type === "hadith" && String(f.item_id) === String(hadithId),
    );

  const toggleHadithFavorite = (h: typeof dailyHadiths[0] | undefined) => {
    if (!h) return;
    const isFav = isHadithFavorited(h.id);
    if (isFav) {
      setFavorites((prev: any[]) =>
        prev.filter(
          (f) =>
            !(f.item_type === "hadith" && String(f.item_id) === String(h.id)),
        ),
      );
    } else {
      const newFav = {
        id: `hadith-${h.id}-${Date.now()}`,
        item_type: "hadith",
        item_id: String(h.id),
        content: {
          id: h.id,
          hadith_text: h.hadith_text,
          source: h.source,
          rumor: h.rumor,
          category: h.category,
          explanation: h.explanation ?? "",
        },
      };
      setFavorites((prev: any[]) => [newFav, ...prev]);
    }
  };

  useEffect(() => {
    if (dailyHadiths.length === 0) return;
    if (selectionHadiths) {
      const idx = Math.max(0, (dayOfYear - 1) % dailyHadiths.length);
      setCurrentId(dailyHadiths[idx]?.id ?? 1);
    } else {
      const randomIdx = Math.floor(Math.random() * dailyHadiths.length);
      setCurrentId(dailyHadiths[randomIdx]?.id ?? 1);
    }
  }, [dayOfYear, selectionHadiths]);

  const hadith = dailyHadiths.find((item) => item.id === currentId) || dailyHadiths[0];

  return (
    <>
    <View style={{ width: "100%", paddingHorizontal: 15 }}>
      <View
        style={{
          backgroundColor: theme.ui.level2,
          paddingVertical: 10,
          paddingHorizontal: 15,
          borderRadius: 20,
          gap: 10,
          borderWidth: 1,
          borderColor: theme.ui.level4,
          elevation: 5,
        }}
      >
        <View style={styles.topRow}>
          {/* Hadis Numarası + Başlık */}
          <View style={styles.titleWrap}>
            <Text allowFontScaling={false} style={[styles.hadithId, { color: theme.brand.gold }]}>
              {hadith?.id}
            </Text>
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={[styles.hadithTitle, { color: theme.text.level1 }]}
            >
              {selectionHadiths ? ". Günün Hadisi" : " . Hadis"}
            </Text>
          </View>

          {/* Kategori Rozeti + Aksiyonlar */}
          <View style={styles.topActions}>
          {/* Favori kalp chip */}
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => toggleHadithFavorite(hadith)}
            style={[
              styles.iconChip,
              {
                backgroundColor: isHadithFavorited(hadith?.id)
                  ? `${theme.error}18`
                  : `${theme.ui.level3}`,
                borderColor: isHadithFavorited(hadith?.id)
                  ? `${theme.error}50`
                  : theme.ui.level4,
              },
            ]}
          >
            <IconSymbol
              family="Ionicons"
              name={isHadithFavorited(hadith?.id) ? "heart" : "heart-outline"}
              size={12}
              color={isHadithFavorited(hadith?.id) ? theme.error : theme.text.level3}
            />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => {
              setAiHadith({
                text: hadith?.hadith_text ?? "",
                source: hadith?.source ?? "",
                rumor: hadith?.rumor ?? "",
                category: hadith?.category ?? "Sahih",
                id: hadith?.id,
              });
              setAiOpen(true);
            }}
            style={[
              styles.iconChip,
              {
                backgroundColor: `${theme.accent}18`,
                borderColor: `${theme.accent}40`,
              },
            ]}
          >
            <IconSymbol family="Ionicons" name="sparkles" size={12} color={theme.accent} />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={handleCopy}
            style={[
              styles.iconChip,
              {
                backgroundColor: copied ? `${theme.success}18` : `${theme.accent}18`,
                borderColor: copied ? `${theme.success}40` : `${theme.accent}40`,
              },
            ]}
          >
            <IconSymbol
              family="Ionicons"
              name={copied ? "checkmark" : "copy-outline"}
              size={12}
              color={copied ? theme.success : theme.accent}
            />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={handleOpenList}
            style={[
              styles.iconChip,
              {
                backgroundColor: `${theme.brand.purple}18`,
                borderColor: `${theme.brand.purple}40`,
              },
            ]}
          >
            <IconSymbol
              family="Ionicons"
              name="open-outline"
              size={12}
              color={theme.brand.purple}
            />
          </TouchableOpacity>
          <View
            style={[
              styles.categoryChip,
              {
                backgroundColor: `${theme.brand.cyan}26`,
                borderColor: theme.brand.cyan,
              },
            ]}
          >
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={[styles.categoryText, { color: theme.brand.cyan }]}
            >
              {hadith?.category}
            </Text>
          </View>
          </View>
        </View>

        {/* Hadis Metni */}
        <Text allowFontScaling={false} style={{ color: theme.brand.emerald, fontWeight: "bold", fontSize: 14 }}>
          {`"${hadith?.hadith_text ?? ""}"`}
        </Text>

        {/* Kaynak / Rivayet */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginVertical: 5 }}>
          <View style={{ width: 10, backgroundColor: theme.success, height: 2 }} />
          <View
            style={{
              flex: 1,
              backgroundColor: `${theme.secondaryAccent}26`,
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderRadius: 10,
              minWidth: 0,
            }}
          >
            <Text allowFontScaling={false} style={{ position: "absolute", top: -7, left: 10, color: theme.accent, fontSize: 10 }}>
              Kaynak
            </Text>
            <Text allowFontScaling={false} numberOfLines={1} style={{ color: theme.text.level1, fontSize: 12, fontWeight: "500" }}>
              {hadith?.source}
            </Text>
          </View>
          <View style={{ width: 10, backgroundColor: theme.success, height: 2 }} />
          <View
            style={{
              flex: 1,
              backgroundColor: `${theme.brand.purple}26`,
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderRadius: 10,
              minWidth: 0,
            }}
          >
            <Text allowFontScaling={false} style={{ position: "absolute", top: -7, left: 10, color: theme.brand.purple, fontSize: 10 }}>
              Rivayet
            </Text>
            <Text allowFontScaling={false} numberOfLines={1} style={{ color: theme.text.level1, fontSize: 12, fontWeight: "500" }}>
              {hadith?.rumor}
            </Text>
          </View>
          <View style={{ width: 10, backgroundColor: theme.success, height: 2 }} />
        </View>

        {/* Açıklama */}
        <View style={{ marginBottom: 5 }}>
          <Text allowFontScaling={false} style={{ fontStyle: "italic", color: theme.text.level1, fontSize: 14 }}>
            {hadith?.explanation}
          </Text>
        </View>

        {/* Navigasyon Butonları (rastgele mod) */}
        {!selectionHadiths && (
          <View style={[styles.navWrap, { borderTopColor: theme.ui.level3 }]}>
            {/* Önceki */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={goPrev}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel="Önceki hadis"
              style={[
                styles.navSideBtn,
                { backgroundColor: theme.ui.level3, borderColor: theme.ui.level4 },
              ]}
            >
              <IconSymbol name="chevron-back" family="Ionicons" size={20} color={theme.text.level2} />
            </TouchableOpacity>

            {/* Karışık (vurgulu birincil aksiyon) */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={goRandom}
              accessibilityLabel="Rastgele hadis"
              style={[styles.navRandomBtn, { backgroundColor: theme.accent }]}
            >
              <IconSymbol name="shuffle" family="Ionicons" size={17} color="#fff" />
              <Text allowFontScaling={false} style={styles.navRandomText}>
                Karışık
              </Text>
            </TouchableOpacity>

            {/* Sonraki */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={goNext}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel="Sonraki hadis"
              style={[
                styles.navSideBtn,
                { backgroundColor: theme.ui.level3, borderColor: theme.ui.level4 },
              ]}
            >
              <IconSymbol name="chevron-forward" family="Ionicons" size={20} color={theme.text.level2} />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>

    <AssistantSheet
      visible={aiOpen}
      onClose={() => {
        setAiOpen(false);
        setAiHadith(null);
      }}
      hadithContext={aiHadith}
    />
    </>
  );
};

export default Hadiths;

const styles = StyleSheet.create({
  topRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 10,
    justifyContent: "space-between",
  },
  titleWrap: {
    alignItems: "flex-end",
    flex: 1,
    flexDirection: "row",
    minWidth: 0,
  },
  hadithId: {
    fontSize: 36,
    fontWeight: "bold",
  },
  hadithTitle: {
    flexShrink: 1,
    fontSize: 16,
    fontWeight: "700",
    paddingBottom: 5,
  },
  topActions: {
    alignItems: "center",
    flexDirection: "row",
    flexShrink: 0,
    flexWrap: "wrap",
    gap: 6,
    justifyContent: "flex-end",
    maxWidth: 154,
    paddingTop: 2,
  },
  iconChip: {
    alignItems: "center",
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: "row",
    gap: 4,
    justifyContent: "center",
    minHeight: 26,
    minWidth: 28,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  categoryChip: {
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: "center",
    maxWidth: 58,
    minHeight: 26,
    paddingHorizontal: 6,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: "bold",
  },
  navWrap: {
    alignItems: "center",
    borderTopWidth: 1,
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    marginTop: 2,
    paddingTop: 12,
  },
  navSideBtn: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    height: 42,
    justifyContent: "center",
    width: 52,
  },
  navRandomBtn: {
    alignItems: "center",
    borderRadius: 12,
    elevation: 2,
    flexDirection: "row",
    gap: 8,
    height: 42,
    justifyContent: "center",
    paddingHorizontal: 26,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 3,
  },
  navRandomText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
});
