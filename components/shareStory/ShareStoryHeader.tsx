import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import React, { memo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

type ShareStoryHeaderProps = {
  disabled: boolean;
  onBack: () => void;
  onOpenDrafts: () => void;
  onOpenSave: () => void;
};

function ShareStoryHeaderComponent({
  disabled,
  onBack,
  onOpenDrafts,
  onOpenSave,
}: ShareStoryHeaderProps) {
  const theme = useTheme();

  const buttonStyle = [
    styles.headerButton,
    {
      backgroundColor: theme.ui.level2,
      opacity: disabled ? 0.5 : 1,
    },
  ];

  return (
    <View style={styles.header}>
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={onBack}
        disabled={disabled}
        style={buttonStyle}
      >
        <IconSymbol
          family="Ionicons"
          name="chevron-back"
          size={20}
          color={theme.text.level2}
        />
      </TouchableOpacity>
      <View style={styles.headerContent}>
        <Text
          allowFontScaling={false}
          style={[styles.headerTitle, { color: theme.text.level1 }]}
        >
          İçerik Tasarla
        </Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={onOpenDrafts}
            disabled={disabled}
            style={buttonStyle}
          >
            <IconSymbol
              family="Ionicons"
              name="folder-open-outline"
              size={18}
              color={theme.text.level2}
            />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={onOpenSave}
            disabled={disabled}
            style={buttonStyle}
          >
            <IconSymbol
              family="Ionicons"
              name="save-outline"
              size={18}
              color={theme.text.level2}
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export const ShareStoryHeader = memo(ShareStoryHeaderComponent);

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 12,
  },
  headerButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  headerContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "900",
  },
  headerActions: {
    flexDirection: "row",
    gap: 12,
  },
});
