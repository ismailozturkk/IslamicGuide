import AssistantSheet from "@/components/AssistantSheet";
import FloatingAssistant from "@/components/FloatingAssistant";
import IconSymbol from "@/components/IconSymbol";
import { Tabs } from "expo-router";
import React, { useState } from "react";
import { View } from "react-native";

export default function TabLayout() {
  const [assistantOpen, setAssistantOpen] = useState(false);

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: "white",
          headerShown: false,
          tabBarInactiveTintColor: "#94a3b8",
          tabBarActiveBackgroundColor: "#1e293b",
          tabBarInactiveBackgroundColor: "#bad5ffff",
          tabBarStyle: {
            height: 70,
            paddingTop: 10,
            paddingBottom: 10,
            marginBottom: 30,
            backgroundColor: "#0F172A",
            borderColor: "#3b4f7eff",
            borderRadius: 15,
            marginHorizontal: 15,
          },
        }}
      >
        <Tabs.Screen
          name="MainScreen"
          options={{
            title: "Ana Ekrann",
            tabBarIcon: ({ color }) => (
              <IconSymbol
                family="Octicons"
                name="home-fill"
                size={28}
                color={color}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="Quran"
          options={{
            title: "Kur'an",
            tabBarIcon: ({ color }) => (
              <IconSymbol
                family="FontAwesome"
                name="book"
                size={28}
                color={color}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="SettingScreen"
          options={{
            title: "Ayarlar Ekranı",
            tabBarIcon: ({ color }) => (
              <IconSymbol
                family="Ionicons"
                name="settings"
                size={28}
                color={color}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="ProfilScreen"
          options={{
            title: "Profil Ekranı",
            tabBarIcon: ({ color }) => (
              <IconSymbol
                family="MaterialIcons"
                name="person"
                size={28}
                color={color}
              />
            ),
          }}
        />
      </Tabs>
      {/* FAB: tüm tab ekranlarında görünsün */}
      <FloatingAssistant onPress={() => setAssistantOpen(true)} />

      {/* Alttan kayan asistan paneli */}
      <AssistantSheet
        visible={assistantOpen}
        onClose={() => setAssistantOpen(false)}
      />
    </View>
  );
}
