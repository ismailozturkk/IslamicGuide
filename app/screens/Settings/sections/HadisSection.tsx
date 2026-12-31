import IconSymbol from "@/components/IconSymbol";
import SwitchToggle from "@/components/SwitchToggle";
import { useSettings } from "@/context/SettingsContext";
import { useTheme } from "@/hooks/useTheme";
import React from "react";
import { Text, View } from "react-native";

const HadisSection = ({ sectionStyle }: { sectionStyle: any }) => {
  const theme = useTheme();
  const { settingsState: settings, updateSetting } = useSettings();

  return (
    <View style={[sectionStyle, { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }]}>
      <IconSymbol name="library-books" family="MaterialIcons" size={24} color={theme.accent} />
      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text allowFontScaling={false} style={{ color: theme.text.level1 }}>Hadis Ayarı</Text>
        <Text allowFontScaling={false} style={{ color: theme.text.level3 }}>
          {settings.selectionHadiths ? "Her gün 1 tane" : "Her girişte rastgele 1 tane"}
        </Text>
      </View>
      <SwitchToggle
        value={settings.selectionHadiths}
        onValueChange={(val) => updateSetting("selectionHadiths", val)}
      />
    </View>
  );
};

export default HadisSection;
