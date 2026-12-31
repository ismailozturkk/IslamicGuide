import AssistantSheet from "@/components/AssistantSheet";
import AdaptiveTabShell from "@/components/navigation/AdaptiveTabShell";
import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/language/i18n";
import { TAB_DEFINITIONS, TabName } from "@/utils/tabBarModel";
import { TabRouter } from "expo-router/react-navigation";
import { Navigator } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { View } from "react-native";

const EN_TAB_LABELS: Record<TabName, string> = {
  MainScreen: "Home",
  Quran: "Quran",
  ToolsScreen: "Tools",
  SettingScreen: "Settings",
  ProfilScreen: "Profile",
};

function TabShellContent({ onOpenAssistant }: { onOpenAssistant: () => void }) {
  const theme = useTheme();
  const { lang } = useTranslation();
  const { state, navigation, descriptors, NavigationContent } =
    Navigator.useContext();

  const tabs = useMemo(
    () =>
      TAB_DEFINITIONS.map((tab) => ({
        ...tab,
        label: lang === "en" ? EN_TAB_LABELS[tab.name] ?? tab.defaultLabel : tab.defaultLabel,
      })),
    [lang],
  );

  const activeRouteName = state.routes[state.index]?.name;

  const handleNavigateTab = useCallback(
    (tabName: TabName) => {
      const targetRoute = state.routes.find((r) => r.name === tabName);
      if (!targetRoute) return;
      const event = navigation.emit({
        type: "tabPress",
        target: targetRoute.key,
        canPreventDefault: true,
      });
      // Odak denetimi yapılmaz: hızlı dokunuşlarda buradaki durum bir adım geride
      // olabilir; zaten açık sekmeye gitmek etkisizdir.
      if (!(event as { defaultPrevented?: boolean }).defaultPrevented) {
        navigation.navigate(targetRoute.name, targetRoute.params);
      }
    },
    [state.routes, navigation],
  );

  const screens = useMemo(() => {
    const map = {} as Record<TabName, React.ReactNode>;
    for (const tab of TAB_DEFINITIONS) {
      const route = state.routes.find((r) => r.name === tab.name);
      map[tab.name] = route ? descriptors[route.key]?.render() : null;
    }
    return map;
  }, [state.routes, descriptors]);

  return (
    <NavigationContent>
      <AdaptiveTabShell
        tabs={tabs}
        screens={screens}
        theme={theme}
        activeRouteName={activeRouteName}
        onNavigateTab={handleNavigateTab}
        onAiPress={onOpenAssistant}
        aiLabel={lang === "en" ? "Islamic Assistant" : "İslami Asistan"}
      />
    </NavigationContent>
  );
}

export default function TabLayout() {
  const theme = useTheme();
  const [assistantOpen, setAssistantOpen] = useState(false);
  const handleOpenAssistant = useCallback(() => setAssistantOpen(true), []);
  const handleCloseAssistant = useCallback(() => setAssistantOpen(false), []);

  return (
    <View style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      <Navigator router={TabRouter} initialRouteName="MainScreen">
        <Navigator.Screen name="MainScreen" options={{ title: "Ana Ekran" }} />
        <Navigator.Screen name="Quran" options={{ title: "Kur'an" }} />
        <Navigator.Screen name="ToolsScreen" options={{ title: "Araçlar" }} />
        <Navigator.Screen name="SettingScreen" options={{ title: "Ayarlar" }} />
        <Navigator.Screen name="ProfilScreen" options={{ title: "Profil" }} />
        <TabShellContent onOpenAssistant={handleOpenAssistant} />
      </Navigator>

      <AssistantSheet visible={assistantOpen} onClose={handleCloseAssistant} />
    </View>
  );
}
