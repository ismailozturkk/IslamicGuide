import IconSymbol from "@/components/IconSymbol";
import SwitchToggle from "@/components/SwitchToggle";
import { useSettings } from "@/context/SettingsContext";
import { useHaptics } from "@/hooks/useHaptics";
import { useTheme } from "@/hooks/useTheme";
import Collapsible from "react-native-collapsible";
import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";

const KazaSection = ({ sectionStyle }: { sectionStyle: any }) => {
  const theme = useTheme();
  const { settingsState: settings, updateSetting } = useSettings();
  const { triggerHaptic } = useHaptics();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <View style={sectionStyle}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <TouchableOpacity
          onPress={() => { if (!settings.showKazaNamaz) return; triggerHaptic(); setIsOpen((p) => !p); }}
          disabled={!settings.showKazaNamaz}
          activeOpacity={0.75}
          style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1, opacity: settings.showKazaNamaz ? 1 : 0.72 }}
        >
          <IconSymbol name="mosque" family="FontAwesome6" size={18} color={theme.accent} />
          <View style={{ flex: 1 }}>
            <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "600", fontSize: 14 }}>Kaza Namaz Takibi</Text>
            <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 11, marginTop: 1 }}>Profil ekranında kaza sayısını göster</Text>
          </View>
          {settings.showKazaNamaz && (
            <View style={{ marginRight: 12 }}>
              <IconSymbol name={isOpen ? "chevron-up" : "chevron-down"} family="Ionicons" size={16} color={theme.text.level4} />
            </View>
          )}
        </TouchableOpacity>
        <SwitchToggle
          value={settings.showKazaNamaz}
          onValueChange={(val: boolean) => { updateSetting("showKazaNamaz", val); setIsOpen(val); }}
        />
      </View>

      <Collapsible collapsed={!(settings.showKazaNamaz && isOpen)}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.ui.level3 }}>
          <View>
            <Text allowFontScaling={false} style={{ color: theme.text.level2, fontWeight: "600", fontSize: 13 }}>Namaz Farz Yaşı</Text>
            <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 11, marginTop: 1 }}>Hesabın başlayacağı yaş</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <TouchableOpacity
              onPress={() => settings.kazaFarzAge > 9 && updateSetting("kazaFarzAge", settings.kazaFarzAge - 1)}
              style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: theme.ui.level3, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: theme.ui.level4 }}
              activeOpacity={0.7}
            >
              <Text style={{ fontSize: 20, color: theme.text.level1, lineHeight: 24 }}>−</Text>
            </TouchableOpacity>
            <Text style={{ fontSize: 18, fontWeight: "800", color: theme.accent, minWidth: 32, textAlign: "center" }}>
              {settings.kazaFarzAge}
            </Text>
            <TouchableOpacity
              onPress={() => settings.kazaFarzAge < 20 && updateSetting("kazaFarzAge", settings.kazaFarzAge + 1)}
              style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: theme.ui.level3, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: theme.ui.level4 }}
              activeOpacity={0.7}
            >
              <Text style={{ fontSize: 20, color: theme.text.level1, lineHeight: 24 }}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Collapsible>
    </View>
  );
};

export default KazaSection;
