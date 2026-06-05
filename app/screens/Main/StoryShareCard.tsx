import ScalePressable from "@/components/ScalePressable";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";

const StoryShareCard = ({ theme }: { theme: any }) => (
  <ScalePressable
    onPress={() => router.push("../screens/Main/ShareStoryScreen" as any)}
    scaleTo={0.985}
    style={[styles.storyCard, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}
    pressedStyle={{ borderColor: `${theme.accent}80` }}
  >
    <LinearGradient
      colors={[`${theme.accent}22`, "transparent", `${theme.brand.gold}18`]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={StyleSheet.absoluteFill}
    />

    <View style={styles.storyTopRow}>
      <View style={styles.storyPreviewStack}>
        <View style={[styles.storyPreviewCard, styles.storyPreviewBack, { backgroundColor: theme.ui.level3, borderColor: theme.ui.level4 }]}>
          <LinearGradient colors={["#0f766e", "#111827", "#7c2d12"]} style={[StyleSheet.absoluteFill, styles.storyPreviewDiagonalGradient]} />
        </View>
        <View style={[styles.storyPreviewCard, styles.storyPreviewMid, { backgroundColor: "#1f2937", borderColor: `${theme.accent}55` }]}>
          <LinearGradient colors={["#0f766e", "#111827", "#7c2d12"]} style={[StyleSheet.absoluteFill, styles.storyPreviewDiagonalGradient]} />
          <View style={[styles.storyPreviewMoon, { backgroundColor: theme.brand.gold }]} />
          <View style={styles.storyPreviewLineLong} />
          <View style={styles.storyPreviewLineShort} />
        </View>
        <View style={[styles.storyPreviewCard, styles.storyPreviewFront, { borderColor: `${theme.accent}75` }]}>
          <LinearGradient colors={["#0f766e", "#111827", "#7c2d12"]} style={StyleSheet.absoluteFill} />
          <Image source={require("@/assets/shareImage/020.jpg")} resizeMode="cover" style={styles.storyPreviewImage} />
          <View style={styles.storyPreviewScrim} />
          <View style={styles.storyPreviewTextBox}>
            <View style={styles.storyPreviewTextLine} />
            <View style={[styles.storyPreviewTextLine, { width: "68%" }]} />
          </View>
        </View>
      </View>

      <View style={styles.storyCopy}>
        <View style={styles.storyEyebrowRow}>
          <Ionicons name="sparkles-outline" size={13} color={theme.accent} />
          <Text allowFontScaling={false} style={[styles.storyEyebrow, { color: theme.accent }]}>
            Story tasarım aracı
          </Text>
        </View>
        <Text allowFontScaling={false} style={[styles.storyTitle, { color: theme.text.level1 }]}>
          Paylaşım İçeriği Hazırla
        </Text>
        <Text allowFontScaling={false} style={[styles.storySub, { color: theme.text.level4 }]} numberOfLines={2}>
          Arka plan, söz ve ayetleri düzenleyip paylaşılabilir görsele dönüştür.
        </Text>
      </View>
    </View>

    <View style={styles.storyBottomRow}>
      <View style={styles.storyToolChips}>
        {[
          { icon: "image-outline", label: "Arka plan" },
          { icon: "text-outline",  label: "Yazı" },
          { icon: "book-outline",  label: "Ayet" },
        ].map((item) => (
          <View key={item.label} style={[styles.storyToolChip, { backgroundColor: theme.ui.level1, borderColor: theme.ui.level3 }]}>
            <Ionicons name={item.icon as any} size={12} color={theme.accent} />
            <Text allowFontScaling={false} style={[styles.storyToolText, { color: theme.text.level3 }]}>{item.label}</Text>
          </View>
        ))}
      </View>
      <View style={[styles.storyCta, { backgroundColor: theme.accent }]}>
        <Text allowFontScaling={false} style={styles.storyCtaText}>Oluştur</Text>
        <Ionicons name="arrow-forward" size={14} color="#fff" />
      </View>
    </View>
  </ScalePressable>
);

export default StoryShareCard;

const styles = StyleSheet.create({
  storyCard: {
    marginHorizontal: 15,
    marginBottom: 8,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  storyTopRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  storyPreviewStack: { width: 76, height: 104, position: "relative", justifyContent: "center" },
  storyPreviewCard: { position: "absolute", width: 54, height: 86, borderRadius: 10, borderWidth: 1, overflow: "hidden" },
  storyPreviewBack: { left: 2, top: 8, transform: [{ rotate: "-8deg" }], opacity: 0.65 },
  storyPreviewMid: { left: 11, top: 6, transform: [{ rotate: "5deg" }], padding: 7 },
  storyPreviewFront: { left: 20, top: 12 },
  storyPreviewMoon: { width: 16, height: 16, borderRadius: 8, marginBottom: 18 },
  storyPreviewLineLong: { width: "86%", height: 3, borderRadius: 2, backgroundColor: "#ffffffcc", marginBottom: 5 },
  storyPreviewLineShort: { width: "58%", height: 3, borderRadius: 2, backgroundColor: "#ffffff88" },
  storyPreviewScrim: { ...StyleSheet.absoluteFillObject, backgroundColor: "#00000030" },
  storyPreviewDiagonalGradient: { opacity: 0.9 },
  storyPreviewImage: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  storyPreviewTextBox: { position: "absolute", left: 7, right: 7, bottom: 12, padding: 5, borderRadius: 7, backgroundColor: "#00000066", gap: 4 },
  storyPreviewTextLine: { width: "100%", height: 3, borderRadius: 2, backgroundColor: "#fff" },
  storyCopy: { flex: 1, gap: 4, minWidth: 0 },
  storyEyebrowRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  storyEyebrow: { fontSize: 10, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.2 },
  storyTitle: { fontSize: 17, fontWeight: "900" },
  storySub: { fontSize: 12, lineHeight: 17 },
  storyBottomRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 12 },
  storyToolChips: { flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 6 },
  storyToolChip: { height: 28, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, paddingHorizontal: 8, borderRadius: 999, borderWidth: 1 },
  storyToolText: { fontSize: 10, fontWeight: "800" },
  storyCta: { height: 34, flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, borderRadius: 999 },
  storyCtaText: { color: "#fff", fontSize: 11, fontWeight: "900" },
});
