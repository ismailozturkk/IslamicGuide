// components/ai-cards/KnowledgeCard.tsx
// Genel İslami bilgi kartı — içerik + anahtar noktalar + kaynaklar

import { trUpper } from "@/utils/turkishText";
import { useTheme } from "@/hooks/useTheme";
import { AIKnowledge, AISource } from "@/lib/aiTypes";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { parseQuranReference, detectSourceType } from "@/lib/aiHelpers";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, Text, View, TouchableOpacity } from "react-native";
import Markdown from "react-native-markdown-display";

export default function KnowledgeCard({
  data,
}: {
  data: AIKnowledge;
}) {
  const theme = useTheme();

  const mdStyles = {
    body: { color: theme.text.level2, fontSize: 14, lineHeight: 22 },
    heading1: { color: theme.accent, marginTop: 8, marginBottom: 4, fontSize: 16 },
    heading2: { color: theme.accent, marginTop: 8, marginBottom: 4, fontSize: 15 },
    strong: { color: theme.accent, fontWeight: "bold" as const },
    em: { fontStyle: "italic" as const },
    paragraph: { marginBottom: 8 },
    code_inline: {
      backgroundColor: theme.ui.level3,
      color: theme.accent,
      padding: 3,
      borderRadius: 4,
    },
  };

  return (
    <View style={[s.card, { backgroundColor: theme.ui.level2 }]}>
      {/* ── Hero Header ───────────────────────────────────────── */}
      <LinearGradient
        colors={["#4FC3F7", "#6C63FF"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={s.hero}
      >
        <Ionicons name="library" size={28} color="#fff" />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text allowFontScaling={false} style={s.heroTitle}>
            {data.title}
          </Text>
          <Text allowFontScaling={false} style={s.heroSummary}>
            {data.summary}
          </Text>
        </View>
      </LinearGradient>

      {/* ── Ana İçerik ────────────────────────────────────────── */}
      {data.content && (
        <View style={s.contentWrap}>
          <Markdown style={mdStyles}>{data.content}</Markdown>
        </View>
      )}

      {/* ── Anahtar Noktalar ──────────────────────────────────── */}
      {data.key_points && data.key_points.length > 0 && (
        <View
          style={[
            s.keyPointsBox,
            {
              backgroundColor: `${theme.accent}12`,
              borderColor: `${theme.accent}30`,
            },
          ]}
        >
          <View style={s.sectionHeader}>
            <Ionicons name="key" size={16} color={theme.accent} />
            <Text
              allowFontScaling={false}
              style={[s.sectionTitle, { color: theme.accent }]}
            >
              Anahtar Noktalar
            </Text>
          </View>
          {data.key_points.map((point, idx) => (
            <View key={idx} style={s.pointRow}>
              <View
                style={[
                  s.pointBullet,
                  { backgroundColor: theme.accent },
                ]}
              />
              <Text
                allowFontScaling={false}
                style={[s.pointText, { color: theme.text.level2 }]}
              >
                {point}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* ── Kaynaklar ─────────────────────────────────────────── */}
      {data.sources && data.sources.length > 0 && (
        <View style={s.sourcesWrap}>
          <View style={s.sectionHeader}>
            <Ionicons name="book" size={16} color={theme.text.level1} />
            <Text
              allowFontScaling={false}
              style={[s.sectionTitle, { color: theme.text.level1, fontSize: 15 }]}
            >
              Kaynaklar
            </Text>
          </View>
          <View style={s.sourcesCol}>
            {data.sources.map((srcRaw, idx) => {
              // Tip belirleme: AI'ın bildirdiği `type` esastır. Yalnızca tip yoksa
              // (eski string/Favori kayıtları) metinden çıkarılır. Böylece hadis
              // kaynağı yanlışlıkla Kur'an gibi gösterilip yanlış yönlendirilmez.
              const raw = srcRaw as any;
              const reference =
                typeof raw === "string" ? raw : String(raw?.reference ?? "");

              let sourceType =
                typeof raw === "string"
                  ? detectSourceType(raw)
                  : String(raw?.type ?? "").toLowerCase() ||
                    detectSourceType(reference);
              if (sourceType === "hadis") sourceType = "hadith";

              const src: AISource = {
                type: sourceType as AISource["type"],
                reference,
                quote: typeof raw === "string" ? undefined : raw?.quote,
              };

              const isQuranSource = sourceType === "quran";
              const isHadithSource = sourceType === "hadith";

              // Tip bazlı tema ayarları
              let sColor = theme.text.level3;
              let sBg = theme.ui.level3;
              let sBorder = theme.ui.level4;
              let sIcon: keyof typeof Ionicons.glyphMap = "document-text";
              let sTitle = "Kaynak";

              if (isQuranSource) {
                sColor = "#00C9A7"; // Yeşilimsi
                sBg = "#00C9A711";
                sBorder = "#00C9A733";
                sIcon = "book-outline";
                sTitle = "Kur'an-ı Kerim";
              } else if (isHadithSource) {
                sColor = "#4FC3F7"; // Mavi
                sBg = "#4FC3F711";
                sBorder = "#4FC3F733";
                sIcon = "chatbubbles-outline";
                sTitle = "Hadis-i Şerif";
              } else if (sourceType === "scholar") {
                sColor = "#9B94FF"; // Mor
                sBg = "#9B94FF11";
                sBorder = "#9B94FF33";
                sIcon = "person-outline";
                sTitle = "Alim / Eser";
              }

              // Yönlendirme YALNIZCA gerçek Kur'an kaynağında ve referans geçerli
              // bir sure/ayete ayrışırsa yapılır.
              const parsedRef = isQuranSource
                ? parseQuranReference(reference)
                : null;

              const BlockContent = (
                <View
                  style={[
                    s.sourceBlock,
                    { backgroundColor: sBg, borderColor: sBorder },
                  ]}
                >
                  <View style={s.sourceBlockHeader}>
                    <Ionicons name={sIcon} size={16} color={sColor} />
                    <Text
                      allowFontScaling={false}
                      style={[s.sourceBlockTitle, { color: sColor }]}
                    >
                      {trUpper(sTitle)}
                    </Text>
                    {parsedRef && (
                      <Ionicons
                        name="chevron-forward"
                        size={14}
                        color={sColor}
                        style={{ marginLeft: "auto" }}
                      />
                    )}
                  </View>
                  <Text
                    allowFontScaling={false}
                    style={[s.sourceReference, { color: theme.text.level1 }]}
                  >
                    {src.reference}
                  </Text>
                  {src.quote && (
                    <Text
                      allowFontScaling={false}
                      style={[s.sourceQuote, { color: theme.text.level3, borderLeftColor: sColor }]}
                    >
                      “{src.quote}”
                    </Text>
                  )}
                </View>
              );

              if (parsedRef) {
                return (
                  <TouchableOpacity
                    key={idx}
                    activeOpacity={0.7}
                    onPress={() => {
                      router.push({
                        pathname: "/screens/Quran/Sura/Sura",
                        params: {
                          index: parsedRef.suraIndex,
                          targetAyah: parsedRef.targetAyah,
                        },
                      });
                    }}
                  >
                    {BlockContent}
                  </TouchableOpacity>
                );
              }

              return <View key={idx}>{BlockContent}</View>;
            })}
          </View>
        </View>
      )}

      {/* ── Tavsiyeler ────────────────────────────────────────── */}
      {data.tips && data.tips.length > 0 && (
        <View
          style={[
            s.tipsBox,
            {
              backgroundColor: `${theme.success}12`,
              borderColor: `${theme.success}30`,
            },
          ]}
        >
          <View style={s.tipsHeader}>
            <Ionicons name="bulb" size={16} color={theme.success} />
            <Text
              allowFontScaling={false}
              style={[s.tipsTitle, { color: theme.success }]}
            >
              Tavsiyeler
            </Text>
          </View>
          {data.tips.map((tip, idx) => (
            <View key={idx} style={s.tipRow}>
              <Text style={{ color: theme.success, fontSize: 12 }}>💡</Text>
              <Text
                allowFontScaling={false}
                style={[s.tipText, { color: theme.text.level2 }]}
              >
                {tip}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: 18, overflow: "hidden" },
  hero: { flexDirection: "row", alignItems: "center", padding: 18 },
  heroTitle: { fontSize: 17, fontWeight: "800", color: "#fff", marginBottom: 4 },
  heroSummary: { fontSize: 12, color: "rgba(255,255,255,0.8)", lineHeight: 17 },
  // Content
  contentWrap: { paddingHorizontal: 14, paddingTop: 14 },
  // Key points
  keyPointsBox: {
    marginHorizontal: 14,
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 13, fontWeight: "700" },
  pointRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginBottom: 6,
  },
  pointBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 7,
  },
  pointText: { fontSize: 13, lineHeight: 20, flex: 1 },
  // Sources
  sourcesWrap: { paddingHorizontal: 14, paddingTop: 16 },
  sourcesCol: { gap: 10 },
  sourceBlock: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  sourceBlockHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  sourceBlockTitle: { fontSize: 12, fontWeight: "700", letterSpacing: 0.5 },
  sourceReference: { fontSize: 14, fontWeight: "600", marginBottom: 4 },
  sourceQuote: {
    fontSize: 13,
    fontStyle: "italic",
    lineHeight: 20,
    marginTop: 6,
    paddingLeft: 10,
    borderLeftWidth: 3,
  },
  // Tips
  tipsBox: {
    margin: 14,
    marginTop: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  tipsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  tipsTitle: { fontSize: 13, fontWeight: "700" },
  tipRow: { flexDirection: "row", gap: 6, marginBottom: 4 },
  tipText: { fontSize: 13, lineHeight: 19, flex: 1 },
});
