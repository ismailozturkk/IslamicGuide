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
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
        <View style={{ flex: 1 }}>
          <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "600", fontSize: 14 }}>Tesbih Ayarları</Text>
          <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 11, marginTop: 1 }}>Zikir alışkanlıklarınızı özelleştirin</Text>
        </View>
      </View>

      <View style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.ui.level3, gap: 16 }}>
        {/* Zikir Modu */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text allowFontScaling={false} style={{ color: theme.text.level2, fontSize: 13, fontWeight: "600" }}>Zikir Modu</Text>
          <View style={{ flexDirection: "row", backgroundColor: theme.ui.level3, borderRadius: 10, padding: 4 }}>
            {([
              { key: "tap" as const, label: "Basma" },
              { key: "tesbih" as const, label: "Tesbih" },
            ]).map(({ key, label }) => {
              const isSelected = settings.dhikrMode === key;
              return (
                <TouchableOpacity key={key} onPress={() => { triggerHaptic(); updateSetting("dhikrMode", key); }} activeOpacity={0.7}
                  style={{ paddingVertical: 6, paddingHorizontal: 16, borderRadius: 8, backgroundColor: isSelected ? theme.accent : "transparent" }}>
                  <Text allowFontScaling={false} style={{ fontSize: 12, fontWeight: isSelected ? "700" : "500", color: isSelected ? theme.ui.level1 : theme.text.level3 }}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Titreşim */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text allowFontScaling={false} style={{ color: theme.text.level2, fontWeight: "600", fontSize: 13 }}>Titreşim Geri Bildirimi</Text>
          <SwitchToggle value={settings.tesbihHaptic} onValueChange={(val: boolean) => updateSetting("tesbihHaptic", val)} />
        </View>
      </View>
    </View>
  );
};

export default TesbihSection;
