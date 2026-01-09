import AssistantSheet from "@/components/AssistantSheet";
import FloatingAssistant from "@/components/FloatingAssistant";
import IconSymbol from "@/components/IconSymbol";
import { Tabs } from "expo-router";
import React, { useState } from "react";
import { View } from "react-native";

export default function TabLayout() {
  const [assistantOpen, setAssistantOpen] = useState(false);

  return (
    <View style={{ flex: 1, backgroundColor: "#0F172A" }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: "white",
          tabBarInactiveTintColor: "#94a3b8",
          tabBarStyle: {
            height: 60,
            paddingTop: 5,
            paddingBottom: 5,
            marginBottom: 30,
            backgroundColor: "#1e293b",
            borderTopColor: "#1e293b",
            borderRadius: 20,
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
                size={24}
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
                size={24}
                color={color}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="ComunityScreen"
          options={{
            title: "Topluluk",
            tabBarIcon: ({ color }) => (
              <IconSymbol
                family="Fontisto"
                name="comments"
                size={24}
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
                size={24}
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
                size={24}
                color={color}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="FloatingCard"
          options={{
            title: "Huzurlu Ayetler",
            tabBarIcon: ({ color }) => (
              <IconSymbol
                family="MaterialIcons"
                name="person"
                size={24}
                color={color}
              />
            ),
          }}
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
