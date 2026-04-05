import AssistantSheet from "@/components/AssistantSheet";
import FloatingAssistant from "@/components/FloatingAssistant";
import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import { BlurView } from "expo-blur";
import { Tabs } from "expo-router";
import React, { useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function TabLayout() {
  const theme = useTheme();
  const [assistantOpen, setAssistantOpen] = useState(false);
  // YENİ: Cihazın güvenli boşluklarını al
  const insets = useSafeAreaInsets();
  // İkon ve yazıyı yatayda düzenleyen yardımcı fonksiyon
  const renderTabIcon = (focused, color, family, name, label) => (
    <View
      style={{
        height: 50, // Boyutu biraz artırdık ki daha ferah dursun
        gap: 5,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Aktif olduğunda ikon boyutunu da hafif büyütebiliriz */}
      <IconSymbol
        family={family}
        name={name}
        size={focused ? 24 : 24}
        color={color}
      />

      {focused && (
        <View
          style={{
            width: 5,
            height: 5,
            backgroundColor: theme.accent,
            borderRadius: 10,
          }}
        />
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarShowLabel: false,
          tabBarHideOnKeyboard: false,
          tabBarActiveTintColor: theme.accent,
          tabBarInactiveTintColor: theme.text.level5,
          // Tıklanan öğenin çevresindeki görünmez kutuyu merkeze hizalar
          tabBarItemStyle: {
            justifyContent: "center",
            alignItems: "center",
          },
          tabBarBackground: () => (
            <BlurView
              tint="dark"
              intensity={50}
              experimentalBlurMethod="dimezisBlurView"
              style={{
                flex: 1,
                borderRadius: 40,
                borderWidth: 1,
                borderColor: `${theme.ui.level4}80`,
                overflow: "hidden",
              }}
            />
          ),
          tabBarStyle: {
            position: "absolute",
            bottom: insets.bottom > 0 ? insets.bottom + 10 : 30,
            left: 20,
            right: 20,
            height: 60,
            paddingTop: 10,
            paddingBottom: 10,
            paddingHorizontal: 25,
            marginHorizontal: 15,
            //marginHorizontal: 20, // left ve right 20 verdiğimiz için buna gerek yok, çakışma yapar
            justifyContent: "center",
            alignItems: "center",
            borderRadius: 40,
            borderTopWidth: 0,
            borderBottomWidth: 0,
            borderLeftWidth: 0,
            borderRightWidth: 0,
            elevation: 0, // Android'de siyah arka plan hatasını önlemek için
          },
        }}
      >
        <Tabs.Screen
          name="MainScreen"
          options={{
            title: "Ana Ekran",
            tabBarIcon: ({ color, focused }) =>
              renderTabIcon(focused, color, "Octicons", "home", "Ana Ekran"),
          }}
        />
        <Tabs.Screen
          name="Quran"
          options={{
            title: "Kur'an",
            tabBarIcon: ({ color, focused }) =>
              renderTabIcon(
                focused,
                color,
                "MaterialCommunityIcons",
                "book-open-variant-outline",
                "Kur'an",
              ),
          }}
        />
        <Tabs.Screen
          name="ComunityScreen"
          options={{
            title: "Topluluk",
            tabBarIcon: ({ color, focused }) =>
              renderTabIcon(focused, color, "AntDesign", "comment", "Topluluk"),
          }}
        />
        <Tabs.Screen
          name="SettingScreen"
          options={{
            title: "Ayarlar",
            tabBarIcon: ({ color, focused }) =>
              renderTabIcon(focused, color, "Feather", "settings", "Ayarlar"),
          }}
        />
        <Tabs.Screen
          name="ProfilScreen"
          options={{
            title: "Profil",
            tabBarIcon: ({ color, focused }) =>
              renderTabIcon(focused, color, "Feather", "user", "Profil"),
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
