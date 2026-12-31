import IconSymbol from "@/components/IconSymbol";
import SwitchToggle from "@/components/SwitchToggle";
import { useSettings } from "@/context/SettingsContext";
import { useHaptics } from "@/hooks/useHaptics";
import { useTheme } from "@/hooks/useTheme";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";

const TesbihSection = ({ sectionStyle }: { sectionStyle: any }) => {
  const theme = useTheme();
  const { settingsState: settings, updateSetting } = useSettings();
  const { triggerHaptic } = useHaptics();

  return (
    <View style={sectionStyle}>
      {/* Zikir Modu satırı */}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
          <IconSymbol name="grain" family="MaterialIcons" size={18} color={theme.accent} />
          <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "600", fontSize: 14 }}>
            Tesbih Modu
          </Text>
        </View>

        {/* Küçük pill seçici */}
        <View style={{ flexDirection: "row", backgroundColor: theme.ui.level3, borderRadius: 10, padding: 3, gap: 2 }}>
          {([
            { key: "tap" as const, label: "Basma" },
            { key: "tesbih" as const, label: "Tesbih" },
          ]).map(({ key, label }) => {
            const isSelected = settings.dhikrMode === key;
            return (
              <TouchableOpacity
                key={key}
                onPress={() => { triggerHaptic(); updateSetting("dhikrMode", key); }}
                activeOpacity={0.7}
                style={{
                  paddingVertical: 5,
                  paddingHorizontal: 13,
                  borderRadius: 8,
                  backgroundColor: isSelected ? theme.accent : "transparent",
                }}
              >
                <Text
                  allowFontScaling={false}
                  style={{
                    fontSize: 12,
                    fontWeight: isSelected ? "700" : "500",
                    color: isSelected ? theme.ui.level1 : theme.text.level3,
                  }}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

    </View>
  );
};

export default TesbihSection;
