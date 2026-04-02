import { useSettings } from "@/context/SettingsContext";
import { Themes, ThemePalette } from "@/theme/Theme";

/**
 * Aktif temayı döndürür.
 *
 * Kullanım:
 *   const theme = useTheme();
 *   <View style={{ backgroundColor: theme.ui.level1 }}>
 *     <Text style={{ color: theme.text.level1 }}>Başlık</Text>
 *   </View>
 */
export function useTheme(): ThemePalette {
  const { settingsState } = useSettings();
  const themeKey = settingsState.theme ?? "blue";
  return Themes[themeKey] ?? Themes["blue"];
}
