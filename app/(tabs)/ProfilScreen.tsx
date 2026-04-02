import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import { useTheme } from "@/hooks/useTheme";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../../database/supabase";
import StatsScreen from "../screens/Profile/StatsScreen";

import { useUserContent } from "@/context/UserContentContext";
import { router } from "expo-router";

const ProfilScreen = () => {
  const theme = useTheme();

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.error("Çıkış hatası:", error.message);
  };

  const {
    favorites,
    displayName,
    email,
    syncCloudManualWithAd,
    userContentState,
  } = useUserContent();

  const [syncing, setSyncing] = useState(false);

  const stats = useMemo(() => {
    let suraCount = 0;
    let ayahCount = 0;
    let aiCount = 0;

    (favorites || []).forEach((fav) => {
      if (fav.item_type === "ayah_group" && Array.isArray(fav.content)) {
        suraCount += 1;
        ayahCount += fav.content.length;
      } else if (fav.item_type === "chatbot") {
        aiCount += 1;
      }
    });

    return { suraCount, ayahCount, aiCount };
  }, [favorites]);

  const handleManualSync = async () => {
    setSyncing(true);
    await syncCloudManualWithAd();
    setSyncing(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      <RamadanPattern opacity={0.3} />
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Header */}
        <View
          style={{
            width: "100%",
            height: 200,
            paddingTop: 50,
            justifyContent: "center",
            alignItems: "center",
            paddingHorizontal: 20,
            backgroundColor: `${theme.ui.level2}C7`,
            borderBottomLeftRadius: 30,
            borderBottomRightRadius: 30,
            elevation: 10,
            marginBottom: 20,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingLeft: 20,
              gap: 30,
              width: "100%",
            }}
          >
            {/* Avatar */}
            <View style={{ width: 120, height: 120, borderRadius: 60, justifyContent: "center", alignItems: "center" }}>
              <View style={{ width: 110, height: 110, borderRadius: 55, justifyContent: "center", alignItems: "center" }}>
                <View style={{ width: 100, height: 100, borderRadius: 50, justifyContent: "center", alignItems: "center" }}>
                  <View style={{ width: 90, height: 90, borderRadius: 45, justifyContent: "center", alignItems: "center" }}>
                    <View
                      style={{
                        justifyContent: "center",
                        alignItems: "center",
                        width: 80,
                        height: 80,
                        borderRadius: 40,
                        backgroundColor: theme.accent,
                      }}
                    >
                      <Text
                        allowFontScaling={false}
                        style={{ color: theme.ui.level1, fontSize: 48, fontWeight: "bold" }}
                      >
                        {displayName ? displayName.slice(0, 1).toUpperCase() : "?"}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>
            <View>
              <Text allowFontScaling={false} style={{ color: theme.text.level1, fontSize: 18, fontWeight: "bold" }}>
                {displayName}
              </Text>
              <Text allowFontScaling={false} style={{ color: theme.brand.cyan, fontSize: 12, fontWeight: "600" }}>
                {email}
              </Text>
            </View>
          </View>
        </View>

        {/* İstatistikler */}
        <View>
          <StatsScreen />
        </View>

        {/* Bulut Senkronizasyon */}
        {!userContentState.isPremium && (
          <View style={{ alignItems: "center", marginTop: 10 }}>
            <TouchableOpacity
              onPress={handleManualSync}
              disabled={syncing}
              style={{
                width: "90%",
                backgroundColor: userContentState.hasUnsyncedChanges
                  ? `${theme.error}1E`
                  : `${theme.success}1E`,
                padding: 12,
                borderRadius: 15,
                borderWidth: 1,
                borderColor: userContentState.hasUnsyncedChanges ? theme.error : theme.success,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
                <IconSymbol
                  family="Ionicons"
                  name={userContentState.hasUnsyncedChanges ? "cloud-upload" : "cloud-done"}
                  size={24}
                  color={userContentState.hasUnsyncedChanges ? theme.error : theme.success}
                />
                <View style={{ flex: 1 }}>
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: userContentState.hasUnsyncedChanges ? theme.error : theme.success,
                      fontWeight: "bold",
                      fontSize: 14,
                    }}
                  >
                    {userContentState.hasUnsyncedChanges
                      ? "Buluta Yedeklenmemiş Veriler Var!"
                      : "Tüm Veriler Buluta Yedeklendi!"}
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={{ color: userContentState.hasUnsyncedChanges ? theme.error : theme.success, fontSize: 11, opacity: 0.7 }}
                  >
                    {userContentState.hasUnsyncedChanges
                      ? "Verileriniz güvende değil, kaybetmemek için hemen yedekleyin!"
                      : "Tebrikler! Verileriniz güvende"}
                  </Text>
                </View>
              </View>
              {syncing ? (
                <ActivityIndicator
                  color={userContentState.hasUnsyncedChanges ? theme.error : theme.success}
                  size="small"
                />
              ) : (
                <IconSymbol
                  family="Ionicons"
                  name={userContentState.hasUnsyncedChanges ? "play-circle" : "checkmark-done-circle"}
                  size={28}
                  color={userContentState.hasUnsyncedChanges ? theme.error : theme.success}
                />
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Favorilerim */}
        <View style={{ justifyContent: "center", alignItems: "center", width: "100%", paddingVertical: 15 }}>
          <TouchableOpacity
            onPress={() => router.push("../screens/Profile/Favorites")}
            style={{
              width: "90%",
              backgroundColor: theme.ui.level2,
              padding: 12,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: theme.ui.level4,
              elevation: 4,
            }}
            activeOpacity={0.8}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 15 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <IconSymbol family="Ionicons" name="heart" size={24} color={theme.error} />
                <Text allowFontScaling={false} style={{ fontSize: 18, fontWeight: "bold", color: theme.accent }}>
                  Favorilerim
                </Text>
              </View>
              <IconSymbol family="Ionicons" name="chevron-forward" size={20} color={theme.accent} />
            </View>

            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                backgroundColor: theme.ui.level1,
                padding: 6,
                borderRadius: 15,
              }}
            >
              {[
                { label: "Sure", value: stats.suraCount, color: theme.brand.cyan },
                { label: "Ayet", value: stats.ayahCount, color: theme.success },
                { label: "Sohbet", value: stats.aiCount, color: theme.warning },
              ].map((item, idx) => (
                <React.Fragment key={item.label}>
                  {idx > 0 && <View style={{ width: 1, backgroundColor: theme.ui.level2 }} />}
                  <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 10, flex: 1 }}>
                    <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 11, marginTop: 4 }}>
                      {item.label}
                    </Text>
                    <Text allowFontScaling={false} style={{ color: item.color, fontSize: 18, fontWeight: "bold" }}>
                      {item.value}
                    </Text>
                  </View>
                </React.Fragment>
              ))}
            </View>
          </TouchableOpacity>
        </View>

        {/* Çıkış Yap */}
        <View style={{ alignItems: "center" }}>
          <TouchableOpacity
            style={{
              width: "90%",
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              gap: 15,
              paddingVertical: 12,
              paddingHorizontal: 20,
              borderRadius: 20,
              backgroundColor: theme.ui.level2,
              borderWidth: 1,
              borderColor: theme.ui.level4,
            }}
            onPress={handleLogout}
            activeOpacity={0.7}
          >
            <IconSymbol family="AntDesign" name="logout" size={24} color={`${theme.text.level4}`} />
            <Text allowFontScaling={false} style={{ color: theme.error, fontSize: 16, fontWeight: "bold" }}>
              Çıkış Yap
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

export default ProfilScreen;
