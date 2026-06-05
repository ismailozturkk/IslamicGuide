import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import specialPrayers from "@/app/screens/Main/IslamicInformation/json/specialPrayers.json";
import React, { memo } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type PrayerStep = {
  rakah: number;
  steps: string[];
};

type PrayerDetail = {
  type: string;
  rakahs: PrayerStep[];
};

type SpecialPrayer = {
  id: number;
  title: string;
  info: string;
  details: PrayerDetail[];
};

const tilavetSajdah = (specialPrayers as SpecialPrayer[]).find(
  (item) => item.id === 14,
);

export const TilavetSajdahChip = memo(
  ({ onPress }: { onPress: () => void }) => {
    const theme = useTheme();

    return (
      <TouchableOpacity
        activeOpacity={0.82}
        onPress={onPress}
        style={[
          styles.chip,
          {
            backgroundColor: theme.accent + "18",
            borderColor: theme.accent + "55",
          },
        ]}
      >
        <IconSymbol
          family="MaterialCommunityIcons"
          name="mosque"
          size={14}
          color={theme.accent}
        />
        <Text
          allowFontScaling={false}
          style={[styles.chipText, { color: theme.accent }]}
        >
          İbadet
        </Text>
      </TouchableOpacity>
    );
  },
);

TilavetSajdahChip.displayName = "TilavetSajdahChip";

export const TilavetSajdahModal = memo(
  ({ visible, onClose }: { visible: boolean; onClose: () => void }) => {
    const theme = useTheme();
    const prayer = tilavetSajdah;

    return (
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={onClose}
      >
        <View style={styles.overlay}>
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: theme.ui.level1,
                borderColor: theme.ui.level3,
              },
            ]}
          >
            <View style={styles.header}>
              <View
                style={[
                  styles.iconCircle,
                  { backgroundColor: theme.warning + "20" },
                ]}
              >
                <IconSymbol
                  family="MaterialCommunityIcons"
                  name="hands-pray"
                  size={22}
                  color={theme.warning}
                />
              </View>
              <View style={styles.titleBlock}>
                <Text
                  allowFontScaling={false}
                  style={[styles.title, { color: theme.text.level1 }]}
                >
                  {prayer?.title ?? "Tilavet Secdesi"}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.subtitle, { color: theme.text.level3 }]}
                >
                  Özel namazlar rehberi
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={onClose}
                style={[styles.closeButton, { backgroundColor: theme.ui.level2 }]}
              >
                <IconSymbol
                  family="Ionicons"
                  name="close"
                  size={20}
                  color={theme.text.level1}
                />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.content}
            >
              <Text
                allowFontScaling={false}
                style={[styles.info, { color: theme.text.level2 }]}
              >
                {prayer?.info}
              </Text>

              {prayer?.details.map((detail) => (
                <View key={detail.type} style={styles.detailSection}>
                  <View
                    style={[
                      styles.typeBadge,
                      { backgroundColor: theme.warning + "22" },
                    ]}
                  >
                    <Text
                      allowFontScaling={false}
                      style={[styles.typeText, { color: theme.warning }]}
                    >
                      {detail.type}
                    </Text>
                  </View>

                  {detail.rakahs.map((rakah) => (
                    <View key={rakah.rakah} style={styles.rakahBlock}>
                      {rakah.steps.map((step, index) => (
                        <View key={`${rakah.rakah}-${index}`} style={styles.step}>
                          <View
                            style={[
                              styles.stepNumber,
                              { backgroundColor: theme.accent + "20" },
                            ]}
                          >
                            <Text
                              allowFontScaling={false}
                              style={[
                                styles.stepNumberText,
                                { color: theme.accent },
                              ]}
                            >
                              {index + 1}
                            </Text>
                          </View>
                          <Text
                            allowFontScaling={false}
                            style={[styles.stepText, { color: theme.text.level2 }]}
                          >
                            {step}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ))}
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  },
);

TilavetSajdahModal.displayName = "TilavetSajdahModal";

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "700",
  },
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.48)",
  },
  sheet: {
    maxHeight: "82%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingTop: 16,
    paddingHorizontal: 18,
    paddingBottom: 22,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
  },
  subtitle: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: "600",
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    paddingTop: 16,
    paddingBottom: 8,
  },
  info: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: "500",
  },
  detailSection: {
    marginTop: 16,
  },
  typeBadge: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: 10,
  },
  typeText: {
    fontSize: 12,
    fontWeight: "800",
  },
  rakahBlock: {
    gap: 10,
  },
  step: {
    flexDirection: "row",
    gap: 10,
  },
  stepNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  stepNumberText: {
    fontSize: 12,
    fontWeight: "800",
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
  },
});
