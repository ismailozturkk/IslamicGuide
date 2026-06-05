import AnimatedTabBar from "@/components/AnimatedTabBar";
import AssistantSheet from "@/components/AssistantSheet";
import FloatingAssistant from "@/components/FloatingAssistant";
import { useTheme } from "@/hooks/useTheme";
import { Tabs } from "expo-router";
import React, { useState } from "react";
import { View } from "react-native";

export default function TabLayout() {
  const theme = useTheme();
  const [assistantOpen, setAssistantOpen] = useState(false);

  return (
    <View style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarShowLabel: false,
          tabBarHideOnKeyboard: true,
          tabBarStyle: { display: "none" },
        }}
        tabBar={(props) => <AnimatedTabBar {...props} />}
      >
        <Tabs.Screen
          name="MainScreen"
          options={{ title: "Ana Ekran" }}
        />
        <Tabs.Screen
          name="Quran"
          options={{ title: "Kur'an" }}
        />
        <Tabs.Screen
          name="ToolsScreen"
          options={{ title: "Araçlar" }}
        />
        <Tabs.Screen
          name="SettingScreen"
          options={{ title: "Ayarlar" }}
        />
        <Tabs.Screen
          name="ProfilScreen"
          options={{ title: "Profil" }}
        />
      </Tabs>

      <FloatingAssistant onPress={() => setAssistantOpen(true)} />
      <AssistantSheet
        visible={assistantOpen}
        onClose={() => setAssistantOpen(false)}
      />
    </View>
  );
}
