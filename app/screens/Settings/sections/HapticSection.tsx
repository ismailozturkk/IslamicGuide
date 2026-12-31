import IconSymbol from "@/components/IconSymbol";
import SwitchToggle from "@/components/SwitchToggle";
import { HapticLevel, useSettings } from "@/context/SettingsContext";
import { useHaptics } from "@/hooks/useHaptics";
import { useTheme } from "@/hooks/useTheme";
import Collapsible from "react-native-collapsible";
import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";

const HAPTIC_LEVELS: { key: HapticLevel; label: string; bars: number; barH: number }[] = [
  { key: "microlight", label: "Mikro",     bars: 1, barH: 6  },
  { key: "ultralight", label: "U. Hafif",  bars: 2, barH: 9  },
  { key: "soft",       label: "Çok Hafif", bars: 3, barH: 12 },
  { key: "light",      label: "Hafif",     bars: 4, barH: 15 },
  { key: "medium",     label: "Orta",      bars: 5, barH: 18 },
  { key: "heavy",      label: "Güçlü",     bars: 6, barH: 22 },
];

const HapticSection = ({ sectionStyle }: { sectionStyle: any }) => {
  const theme = useTheme();
  const { settingsState: settings, updateSetting } = useSettings();
  const { triggerHaptic } = useHaptics();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <View style={sectionStyle}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <TouchableOpacity
          onPress={() => { if (!settings.hapticEnabled) return; triggerHaptic(); setIsOpen((p) => !p); }}
          disabled={!settings.hapticEnabled}
          activeOpacity={0.75}
          style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1, opacity: settings.hapticEnabled ? 1 : 0.72 }}
        >
          <IconSymbol name="vibrate" family="MaterialCommunityIcons" size={18} color={theme.accent} />
          <View style={{ flex: 1 }}>
            <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "600", fontSize: 14 }}>Titreşim (Haptic)</Text>
            <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 11, marginTop: 1 }}>Tab bar ve buton geri bildirimleri</Text>
          </View>
          {settings.hapticEnabled && (
            <View style={{ marginRight: 12 }}>
              <IconSymbol name={isOpen ? "chevron-up" : "chevron-down"} family="Ionicons" size={16} color={theme.text.level4} />
            </View>
          )}
        </TouchableOpacity>
        <SwitchToggle
          value={settings.hapticEnabled}
          onValueChange={(val: boolean) => { updateSetting("hapticEnabled", val); setIsOpen(val); }}
        />
      </View>

      <Collapsible collapsed={!(settings.hapticEnabled && isOpen)}>
        <View style={{ marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: theme.ui.level3 }}>
          <View style={{ gap: 8 }}>
            <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 11, fontWeight: "600", letterSpacing: 0.5, marginBottom: 2 }}>
              TİTREŞİM ŞİDDETİ
            </Text>
            <View style={{ flexDirection: "row", gap: 6 }}>
              {HAPTIC_LEVELS.map(({ key, label, bars, barH }) => {
                const isSelected = settings.hapticLevel === key;
                return (
                  <TouchableOpacity key={key} onPress={() => { updateSetting("hapticLevel", key); triggerHaptic(key); }} activeOpacity={0.7}
                    style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 4, borderRadius: 12, borderWidth: 1.5, alignItems: "center", gap: 6, backgroundColor: isSelected ? `${theme.accent}18` : theme.ui.level2, borderColor: isSelected ? theme.accent : theme.ui.level4 }}>
                    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 2, height: 20 }}>
                      {Array.from({ length: bars }).map((_, i) => {
                        const h = bars === 1 ? barH : Math.round(barH * (0.5 + (i / (bars - 1)) * 0.5));
                        return (
                          <View key={i} style={{ width: 4, height: h, borderRadius: 2, backgroundColor: isSelected ? theme.accent : theme.ui.level5, opacity: isSelected ? 1 : 0.6 + i * 0.1 }} />
                        );
                      })}
                    </View>
                    <Text allowFontScaling={false} style={{ color: isSelected ? theme.accent : theme.text.level4, fontSize: 10, fontWeight: isSelected ? "700" : "400", textAlign: "center" }}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Titreşim Alanları */}
          <View style={{ gap: 8, marginTop: 6, paddingTop: 14, borderTopWidth: 1, borderTopColor: theme.ui.level3 }}>
            <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 11, fontWeight: "600", letterSpacing: 0.5 }}>
              TİTREŞİM ALANLARI
            </Text>
            
            <View style={{ gap: 12, marginTop: 4 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text allowFontScaling={false} style={{ color: theme.text.level2, fontSize: 13, fontWeight: "600" }}>Ana Menü & Tıklamalar</Text>
                <SwitchToggle 
                  value={settings.hapticMainMenu} 
                  onValueChange={(v) => { triggerHaptic(); updateSetting("hapticMainMenu", v); }} 
                />
              </View>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text allowFontScaling={false} style={{ color: theme.text.level2, fontSize: 13, fontWeight: "600" }}>Tesbih & Zikirmatik</Text>
                <SwitchToggle 
                  value={settings.tesbihHaptic} 
                  onValueChange={(v) => { triggerHaptic(); updateSetting("tesbihHaptic", v); }} 
                />
              </View>
            </View>
          </View>
        </View>
      </Collapsible>
    </View>
  );
};

export default HapticSection;
