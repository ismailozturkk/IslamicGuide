import { useCustomThemes } from "@/context/CustomThemesContext";
import { useSettings } from "@/context/SettingsContext";
import { ThemePalette } from "@/theme/Theme";

export function useTheme(): ThemePalette {
  const { settingsState } = useSettings();
  const { resolvePalette } = useCustomThemes();
  return resolvePalette(settingsState.theme ?? "blue");
}
