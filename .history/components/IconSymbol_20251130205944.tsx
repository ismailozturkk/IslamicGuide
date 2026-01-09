import AntDesign from "@expo/vector-icons/AntDesign";
import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import FontAwesome6 from "@expo/vector-icons/FontAwesome6";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import Octicons from "@expo/vector-icons/Octicons";
import SimpleLineIcons from "@expo/vector-icons/SimpleLineIcons";
import Zocial from "@expo/vector-icons/Zocial";
import React from "react";

type IconSymbolProps = {
  family:
    | "AntDesign"
    | "FontAwesome5"
    | "FontAwesome6"
    | "MaterialCommunityIcons"
    | "MaterialIcons"
    | "Octicons"
    | "SimpleLineIcons"
    | "Zocial";
  name: string;
  size?: number;
  color?: string;
};

const ICON_FAMILIES = {
  AntDesign,
  FontAwesome5,
  FontAwesome6,
  MaterialCommunityIcons,
  MaterialIcons,
  Octicons,
  SimpleLineIcons,
  Zocial,
};

export default function IconSymbol({
  family,
  name,
  size = 24,
  color = "#000",
}: IconSymbolProps) {
  const IconComponent = ICON_FAMILIES[family];

  if (!IconComponent) {
    console.warn(`Icon family '${family}' is not valid.`);
    return null;
  }

  return <IconComponent name={name} size={size} color={color} />;
}
