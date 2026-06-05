import ScalePressable from "@/components/ScalePressable";
import { useSettings } from "@/context/SettingsContext";
import {
  getCachedPrayerRequests,
  getRecentPrayerRequests,
  PrayerPreview,
} from "@/services/communityPrayerService";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

const CAT_COLORS: Record<string, string> = {
  "Hastalık & Şifa": "#10b981",
  "Sınav & Başarı": "#f59e0b",
  "İş & Rızık": "#3b82f6",
  "Tövbe & Mağfiret": "#a855f7",
  Genel: "#6366f1",
};

const CommunityPrayersCard = ({ theme }: { theme: any }) => {
  const { settingsState } = useSettings();
  const [recentPrayers, setRecentPrayers] = useState<PrayerPreview[]>([]);

  useEffect(() => {
    const cached = getCachedPrayerRequests(settingsState.language);
    if (cached) setRecentPrayers(cached.slice(0, 3));
    getRecentPrayerRequests(settingsState.language, 3)
      .then(setRecentPrayers)
      .catch(() => {});
  }, [settingsState.language]);

  return (
    <ScalePressable
      onPress={() => router.push("../screens/ComunityScreen" as any)}
      style={[styles.communityCard, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}
      pressedStyle={{ borderColor: `${theme.accent}70` }}
    >
      <View style={styles.communityHeader}>
        <View style={styles.communityHeaderLeft}>
          <View style={[styles.communityIconBadge, { backgroundColor: `${theme.accent}18` }]}>
            <Ionicons name="people-outline" size={20} color={theme.accent} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text allowFontScaling={false} style={[styles.communityTitle, { color: theme.text.level1 }]}>
              Dua Topluluğu
            </Text>
            <Text allowFontScaling={false} style={[styles.communitySub, { color: theme.text.level4 }]}>
              Paylaş ve dualara ortak ol
            </Text>
          </View>
        </View>
        <View style={[styles.communityCtaPill, { backgroundColor: `${theme.accent}14` }]}>
          <Text allowFontScaling={false} style={[styles.communityCtaText, { color: theme.accent }]}>Aç</Text>
          <Ionicons name="arrow-forward" size={12} color={theme.accent} />
        </View>
      </View>

      <View style={styles.communityChipArea}>
        {recentPrayers.length === 0 ? (
          <View style={[styles.communityEmptyChip, { backgroundColor: theme.ui.level3 }]}>
            <Ionicons name="add-circle-outline" size={15} color={theme.text.level5} />
            <Text allowFontScaling={false} style={[styles.communityEmptyText, { color: theme.text.level5 }]}>
              İlk dua isteğini paylaş
            </Text>
          </View>
        ) : (
          recentPrayers.map((item) => {
            const dotColor = CAT_COLORS[item.category] || theme.accent;
            return (
              <View key={item.id} style={[styles.communityPrayerChip, { backgroundColor: theme.ui.level3, borderColor: theme.ui.level4 }]}>
                <View style={styles.communityPrayerChipTop}>
                  <View style={[styles.prayerCategoryDot, { backgroundColor: dotColor }]} />
                  <Text allowFontScaling={false} numberOfLines={1} style={[styles.prayerCategory, { color: dotColor }]}>
                    {item.category || "Genel"}
                  </Text>
                  <View style={[styles.communityCountPill, { backgroundColor: `${dotColor}18` }]}>
                    <Text allowFontScaling={false} style={[styles.communityCountText, { color: dotColor }]}>
                      {item.prayer_count}
                    </Text>
                  </View>
                </View>
                <Text allowFontScaling={false} numberOfLines={2} style={[styles.prayerPreviewText, { color: theme.text.level2 }]}>
                  {item.content}
                </Text>
              </View>
            );
          })
        )}
      </View>

      <View style={[styles.communityFooter, { borderTopColor: theme.ui.level3, backgroundColor: `${theme.accent}0a` }]}>
        <View style={[styles.communityFooterIcon, { backgroundColor: theme.accent }]}>
          <Ionicons name="add" size={14} color="#fff" />
        </View>
        <Text allowFontScaling={false} style={[styles.communityFooterText, { color: theme.accent }]}>
          Dua isteği paylaş veya amin de
        </Text>
      </View>
    </ScalePressable>
  );
};

export default CommunityPrayersCard;

const styles = StyleSheet.create({
  communityCard: {
    marginHorizontal: 15,
    marginBottom: 8,
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  communityHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, paddingHorizontal: 14, paddingTop: 14, paddingBottom: 10 },
  communityHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  communityIconBadge: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  communityTitle: { fontSize: 15, fontWeight: "800" },
  communitySub: { fontSize: 11, lineHeight: 15 },
  communityCtaPill: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 999 },
  communityCtaText: { fontSize: 11, fontWeight: "900" },
  communityCountPill: { flexDirection: "row", alignItems: "center", justifyContent: "center", minWidth: 24, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 999 },
  communityCountText: { fontSize: 10, fontWeight: "900" },
  communityChipArea: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 4, paddingHorizontal: 12, paddingBottom: 12 },
  communityEmptyChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14 },
  communityEmptyText: { fontSize: 12 },
  communityFooter: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 11, borderTopWidth: 1 },
  communityFooterIcon: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  communityFooterText: { fontSize: 12, fontWeight: "800" },
  communityPrayerChip: { width: "32%", minHeight: 72, borderRadius: 14, borderWidth: 1, paddingVertical: 4, paddingHorizontal: 8, gap: 7 },
  communityPrayerChipTop: { flexDirection: "row", alignItems: "center", gap: 6 },
  prayerCategoryDot: { width: 7, height: 7, borderRadius: 4, flexShrink: 0 },
  prayerPreviewText: { fontSize: 12, fontWeight: "600", lineHeight: 16 },
  prayerCategory: { flex: 1, fontSize: 10, fontWeight: "900" },
});
