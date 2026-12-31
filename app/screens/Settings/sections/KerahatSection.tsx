import IconSymbol from "@/components/IconSymbol";
import SwitchToggle from "@/components/SwitchToggle";
import { useSettings } from "@/context/SettingsContext";
import { useHaptics } from "@/hooks/useHaptics";
import { useTheme } from "@/hooks/useTheme";
import Collapsible from "react-native-collapsible";
import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";

const SliderRow = ({
  theme,
  value,
  min,
  max,
  step,
  onDecrement,
  onIncrement,
  label,
}: {
  theme: any;
  value: number;
  min: number;
  max: number;
  step?: number;
  onDecrement: () => void;
  onIncrement: () => void;
  label: string;
}) => (
  <View style={{ gap: 10 }}>
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <Text allowFontScaling={false} style={{ color: theme.text.level2, fontSize: 13, fontWeight: "700" }}>{label}</Text>
      <Text allowFontScaling={false} style={{ color: theme.accent, fontSize: 13, fontWeight: "800" }}>{value} dk</Text>
    </View>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <TouchableOpacity onPress={onDecrement} disabled={value <= min}
        style={{ width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: theme.ui.level3, opacity: value <= min ? 0.45 : 1 }}>
        <IconSymbol name="remove" family="Ionicons" size={18} color={theme.text.level2} />
      </TouchableOpacity>
      <View style={{ flex: 1, height: 8, borderRadius: 999, overflow: "hidden", backgroundColor: theme.ui.level3 }}>
        <View style={{ width: `${((value - min) / (max - min)) * 100}%`, height: "100%", borderRadius: 999, backgroundColor: theme.accent }} />
      </View>
      <TouchableOpacity onPress={onIncrement} disabled={value >= max}
        style={{ width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: theme.ui.level3, opacity: value >= max ? 0.45 : 1 }}>
        <IconSymbol name="add" family="Ionicons" size={18} color={theme.text.level2} />
      </TouchableOpacity>
    </View>
  </View>
);

const KerahatSection = ({ sectionStyle }: { sectionStyle: any }) => {
  const theme = useTheme();
  const { settingsState: settings, updateSetting } = useSettings();
  const { triggerHaptic } = useHaptics();
  const [kerahatOpen, setKerahatOpen] = useState(false);

  return (
    <>
      {/* Kerahat Vakti Ayarları */}
      <View style={sectionStyle}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <TouchableOpacity
            onPress={() => { if (!(settings.kerahatEnabled ?? true)) return; triggerHaptic(); setKerahatOpen((p) => !p); }}
            disabled={!(settings.kerahatEnabled ?? true)}
            activeOpacity={0.75}
            style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1, opacity: (settings.kerahatEnabled ?? true) ? 1 : 0.72 }}
          >
            <IconSymbol name="weather-sunset-down" family="MaterialCommunityIcons" size={20} color={theme.accent} />
            <View style={{ flex: 1 }}>
              <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "600", fontSize: 14 }}>Kerahat Vakti</Text>
              <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 11, marginTop: 1, lineHeight: 15 }}>
                Sabah/akşam namazı geri sayım süresi
              </Text>
            </View>
            {(settings.kerahatEnabled ?? true) && (
              <View style={{ marginRight: 12 }}>
                <IconSymbol name={kerahatOpen ? "chevron-up" : "chevron-down"} family="Ionicons" size={16} color={theme.text.level4} />
              </View>
            )}
          </TouchableOpacity>
          <SwitchToggle
            value={settings.kerahatEnabled ?? true}
            onValueChange={(val: boolean) => { updateSetting("kerahatEnabled", val); setKerahatOpen(val); }}
          />
        </View>

        <Collapsible collapsed={!((settings.kerahatEnabled ?? true) && kerahatOpen)}>
          <View style={{ marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: theme.ui.level3 }}>
            <SliderRow
              theme={theme}
              label="Keraat vakti"
              value={settings.kerahatDuration ?? 45}
              min={15}
              max={90}
              onDecrement={() => { triggerHaptic(); updateSetting("kerahatDuration", Math.max(15, (settings.kerahatDuration ?? 45) - 5)); }}
              onIncrement={() => { triggerHaptic(); updateSetting("kerahatDuration", Math.min(90, (settings.kerahatDuration ?? 45) + 5)); }}
            />
          </View>
        </Collapsible>
      </View>

    </>
  );
};

export default KerahatSection;
