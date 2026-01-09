import React from "react";

import { useColorScheme } from "@/hooks/use-color-scheme";
import { Badge, Icon, NativeTabs } from "expo-router/unstable-native-tabs";
import { DynamicColorIOS } from "react-native";
export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <NativeTabs
      labelStyle={{
        // For the text color
        color: DynamicColorIOS({
          dark: "white",
          light: "black",
        }),
      }}
      // For the selected icon color
      tintColor={DynamicColorIOS({
        dark: "white",
        light: "black",
      })}
    >
      <NativeTabs.Trigger name="index">
        <Icon
          sf={{ default: "house", selected: "house.fill" }}
          drawable="custom_home_drawable"
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="explore">
        <Icon
          src={{
            default: require("../../../assets/setting_icon.png"),
            selected: require("../../../assets/selected_setting_icon.png"),
          }}
        />
        <Badge>3</Badge>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
