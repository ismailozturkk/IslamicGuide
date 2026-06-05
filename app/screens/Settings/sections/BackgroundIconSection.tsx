import IconSymbol from "@/components/IconSymbol";
import SwitchToggle from "@/components/SwitchToggle";
import { useSettings } from "@/context/SettingsContext";
import { useTheme } from "@/hooks/useTheme";
import Collapsible from "react-native-collapsible";
import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";

const BackgroundIconSection = ({ sectionStyle }: { sectionStyle: any }) => {
  const theme = useTheme();
  const { settingsState: settings, updateSetting } = useSettings();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <View style={sectionStyle}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <TouchableOpacity
          onPress={() => { if (!settings.showRamadanPattern) return; setIsOpen((p) => !p); }}
          disabled={!settings.showRamadanPattern}
          activeOpacity={0.75}
          style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1, opacity: settings.showRamadanPattern ? 1 : 0.72 }}
        >
          <IconSymbol name="sparkles" family="Ionicons" size={18} color={theme.accent} />
          <View style={{ flex: 1 }}>
            <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "600", fontSize: 14 }}>Arka Plan İkonu</Text>
            <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 11, marginTop: 1 }}>Ekranlarda kullanılan arka plan ikonları</Text>
          </View>
          {settings.showRamadanPattern && (
            <View style={{ marginRight: 12 }}>
              <IconSymbol name={isOpen ? "chevron-up" : "chevron-down"} family="Ionicons" size={16} color={theme.text.level4} />
            </View>
          )}
        </TouchableOpacity>
        <SwitchToggle
          value={settings.showRamadanPattern}
          onValueChange={(val: boolean) => { updateSetting("showRamadanPattern", val); setIsOpen(val); }}
        />
      </View>

      <Collapsible collapsed={!(settings.showRamadanPattern && isOpen)}>
        <View style={{ marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: theme.ui.level3, gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text allowFontScaling={false} style={{ color: theme.text.level2, fontSize: 13, fontWeight: "700" }}>Saydamlık</Text>
            <Text allowFontScaling={false} style={{ color: theme.accent, fontSize: 13, fontWeight: "800" }}>
              {settings.backgroundIconOpacity.toFixed(1)}
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <TouchableOpacity
              onPress={() => { const next = Math.max(0.1, Math.round((settings.backgroundIconOpacity - 0.1) * 10) / 10); updateSetting("backgroundIconOpacity", next); }}
              disabled={settings.backgroundIconOpacity <= 0.1}
              style={{ width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: theme.ui.level3, opacity: settings.backgroundIconOpacity <= 0.1 ? 0.45 : 1 }}
            >
              <IconSymbol name="remove" family="Ionicons" size={18} color={theme.text.level2} />
            </TouchableOpacity>
            <View style={{ flex: 1, height: 8, borderRadius: 999, overflow: "hidden", backgroundColor: theme.ui.level3 }}>
              <View style={{ width: `${settings.backgroundIconOpacity * 100}%`, height: "100%", borderRadius: 999, backgroundColor: theme.accent }} />
            </View>
            <TouchableOpacity
              onPress={() => { const next = Math.min(1, Math.round((settings.backgroundIconOpacity + 0.1) * 10) / 10); updateSetting("backgroundIconOpacity", next); }}
              disabled={settings.backgroundIconOpacity >= 1}
              style={{ width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: theme.ui.level3, opacity: settings.backgroundIconOpacity >= 1 ? 0.45 : 1 }}
            >
              <IconSymbol name="add" family="Ionicons" size={18} color={theme.text.level2} />
            </TouchableOpacity>
          </View>
        </View>
      </Collapsible>
    </View>
  );
};

export default BackgroundIconSection;
