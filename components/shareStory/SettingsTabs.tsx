import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import React, { memo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export type ShareStorySettingsTab = "background" | "content" | "style";

type SettingsTabsProps = {
  activeTab: ShareStorySettingsTab;
  onChangeTab: (tab: ShareStorySettingsTab) => void;
};

const TABS: {
  id: ShareStorySettingsTab;
  icon: "image-outline" | "layers-outline" | "color-palette-outline";
  label: string;
}[] = [
  { id: "background", icon: "image-outline", label: "Arka Plan" },
  { id: "content", icon: "layers-outline", label: "İçerikler" },
  { id: "style", icon: "color-palette-outline", label: "Stil" },
];

function SettingsTabsComponent({ activeTab, onChangeTab }: SettingsTabsProps) {
  const theme = useTheme();

  return (
    <View style={styles.editorTabsRow}>
      {TABS.map((tab) => {
        const isSelected = activeTab === tab.id;
        return (
          <TouchableOpacity
            key={tab.id}
            activeOpacity={0.8}
            onPress={() => onChangeTab(tab.id)}
            style={[
              styles.editorTab,
              {
                backgroundColor: isSelected ? theme.accent : theme.ui.level2,
                borderColor: isSelected ? theme.accent : theme.ui.level3,
              },
            ]}
          >
            <IconSymbol
              family="Ionicons"
              name={tab.icon}
              size={16}
              color={isSelected ? "#fff" : theme.text.level3}
            />
            <Text
              allowFontScaling={false}
              style={[
                styles.editorTabText,
                { color: isSelected ? "#fff" : theme.text.level3 },
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export const SettingsTabs = memo(SettingsTabsComponent);

const styles = StyleSheet.create({
  editorTabsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 4,
  },
  editorTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  editorTabText: {
    fontSize: 12,
    fontWeight: "800",
  },
});
