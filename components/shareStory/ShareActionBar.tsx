import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import React, { memo } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type ShareActionBarProps = {
  disabled: boolean;
  sharing: boolean;
  onOpenSettings: () => void;
  onShare: () => void;
};

function ShareActionBarComponent({
  disabled,
  sharing,
  onOpenSettings,
  onShare,
}: ShareActionBarProps) {
  const theme = useTheme();

  return (
    <View style={styles.shareActionRow}>
      <TouchableOpacity
        activeOpacity={0.86}
        onPress={onShare}
        disabled={disabled}
        style={[
          styles.shareButton,
          {
            backgroundColor: theme.accent,
            opacity: disabled ? 0.72 : 1,
          },
        ]}
      >
        <View style={styles.shareButtonGlow} />
        <View style={styles.shareButtonIconWrap}>
          {sharing ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <IconSymbol
              family="Ionicons"
              name="share-social"
              size={22}
              color="#fff"
            />
          )}
        </View>
        <View style={styles.shareButtonCopy}>
          <Text allowFontScaling={false} style={styles.shareButtonText}>
            {sharing ? "Görsel hazırlanıyor" : "Tasarımı Paylaş"}
          </Text>
          <Text allowFontScaling={false} style={styles.shareButtonSubText}>
            PNG olarak dışa aktar
          </Text>
        </View>
        <IconSymbol
          family="Ionicons"
          name="chevron-forward"
          size={20}
          color="#fff"
        />
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.82}
        onPress={onOpenSettings}
        style={[
          styles.settingsToggleButton,
          {
            backgroundColor: theme.ui.level2,
            borderColor: theme.ui.level3,
          },
        ]}
      >
        <IconSymbol
          family="Ionicons"
          name="options-outline"
          size={24}
          color={theme.text.level2}
        />
      </TouchableOpacity>
    </View>
  );
}

export const ShareActionBar = memo(ShareActionBarComponent);

const styles = StyleSheet.create({
  shareActionRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "stretch",
    gap: 10,
  },
  shareButton: {
    flex: 1,
    minHeight: 66,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "space-between",
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.24,
    shadowRadius: 18,
    elevation: 10,
  },
  shareButtonGlow: {
    position: "absolute",
    top: -24,
    right: -18,
    width: 116,
    height: 116,
    borderRadius: 58,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  shareButtonIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  shareButtonCopy: {
    flex: 1,
    gap: 2,
  },
  shareButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "900",
  },
  shareButtonSubText: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 11,
    fontWeight: "800",
  },
  settingsToggleButton: {
    width: 66,
    minHeight: 66,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 7,
  },
});
