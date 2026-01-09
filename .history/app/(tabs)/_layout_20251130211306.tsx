import IconSymbol from "@/components/IconSymbol";
import { Tabs } from "expo-router";
import React from "react";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "white",
        headerShown: false,
        tabBarInactiveTintColor: "#94a3b8",

        tabBarStyle: {
          paddingBottom: 5,
          backgroundColor: "#0F172A",
          borderTopColor: "#293a63ff",
        },
      }}
    >
      <Tabs.Screen
        name="MainScreen"
        options={{
          title: "MainScreen",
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
          title: "Quran",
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
        name="ProfilScreen"
        options={{
          title: "ProfilScreen",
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
  );
}
