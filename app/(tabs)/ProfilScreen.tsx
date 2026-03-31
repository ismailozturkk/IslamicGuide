import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../../database/supabase";
import StatsScreen from "../screens/Profile/StatsScreen";

import { useSettings } from "@/context/SettingsContext";
import { useUserContent } from "@/context/UserContentContext";
import { router } from "expo-router";

const ProfilScreen = () => {
  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.error("Çıkış hatası:", error.message);
  };

  // 🌟 YENİ: Ayarları ve Senkronizasyon fonksiyonunu çekiyoruz
  // Kullanıcı ve Favori verileri buradan gelir
  const {
    favorites,
    displayName,
    email,
    syncCloudManualWithAd,
    userContentState,
  } = useUserContent();

  // Ayarlar buradan gelir (Dosyandaki diğer kodlar bozulmasın diye 'settingsState'i 'settings' adıyla çekiyoruz)
  const { settingsState: settings } = useSettings();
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
    <View style={{ flex: 1, backgroundColor: "#0F172A" }}>
      <RamadanPattern opacity={0.3} />
      <ScrollView>
        <View style={styles.header}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingLeft: 20,
              gap: 30,
              width: "100%",
            }}
          >
            <View
              style={{
                width: 120,
                height: 120,
                borderRadius: 50,
                justifyContent: "center",
                alignItems: "center",
                shadowColor: "#eeff00",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
                elevation: 0,
              }}
            >
              <View
                style={{
                  width: 110,
                  height: 110,
                  borderRadius: 50,
                  justifyContent: "center",
                  alignItems: "center",
                  shadowColor: "#ff5e00",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.25,
                  shadowRadius: 3.84,
                  elevation: 0,
                }}
              >
                <View
                  style={{
                    width: 100,
                    height: 100,
                    borderRadius: 50,
                    justifyContent: "center",
                    alignItems: "center",
                    shadowColor: "#ff0000",
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.25,
                    shadowRadius: 3.84,
                    elevation: 0,
                  }}
                >
                  <View
                    style={{
                      width: 90,
                      height: 90,
                      borderRadius: 50,
                      justifyContent: "center",
                      alignItems: "center",
                      shadowColor: "#ff0000",
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.25,
                      shadowRadius: 3.84,
                      elevation: 0,
                    }}
                  >
                    <View style={styles.avatarCircle}>
                      <Text
                        style={{
                          color: "#0F172A",
                          fontSize: 48,
                          fontWeight: "bold",
                        }}
                      >
                        {displayName
                          ? displayName.slice(0, 1).toUpperCase()
                          : "?"}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>
            <View>
              <Text
                style={{ color: "#ffffffff", fontSize: 18, fontWeight: "bold" }}
              >
                {displayName}
              </Text>
              <Text
                style={{ color: "#c5fffc", fontSize: 12, fontWeight: "600" }}
              >
                {email}
              </Text>
            </View>
          </View>
        </View>

        <View>
          <StatsScreen />
        </View>

        {/* 🌟 YENİ: SENKRONİZASYON BEKLEYEN DEĞİŞİKLİK VARSA REKLAM BUTONU ÇIKAR userContentState.hasUnsyncedChanges &&*/}
        {!userContentState.isPremium && (
          <View style={{ alignItems: "center", marginTop: 10 }}>
            <TouchableOpacity
              onPress={handleManualSync}
              disabled={syncing}
              style={{
                width: "90%",
                backgroundColor: userContentState.hasUnsyncedChanges
                  ? "#ef444430"
                  : "#10b98130",
                padding: 12,
                borderRadius: 15,
                borderWidth: 1,
                borderColor: userContentState.hasUnsyncedChanges
                  ? "#ef4444"
                  : "#10b981",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  flex: 1,
                }}
              >
                <IconSymbol
                  family="Ionicons"
                  name={
                    userContentState.hasUnsyncedChanges
                      ? "cloud-upload"
                      : "cloud-done"
                  }
                  size={24}
                  color={
                    userContentState.hasUnsyncedChanges ? "#ef4444" : "#10b981"
                  }
                />
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: userContentState.hasUnsyncedChanges
                        ? "#ef4444"
                        : "#10b981",
                      fontWeight: "bold",
                      fontSize: 14,
                    }}
                  >
                    {userContentState.hasUnsyncedChanges
                      ? "Buluta Yedeklenmemiş Veriler Var!"
                      : "Tüm Veriler Buluta Yedeklendi!"}
                  </Text>
                  <Text
                    style={{
                      color: userContentState.hasUnsyncedChanges
                        ? "#f87171"
                        : "#10b98198",
                      fontSize: 11,
                    }}
                  >
                    {userContentState.hasUnsyncedChanges
                      ? "Verileriniz güvende değil, kaybetmemek için hemen yedekleyin!"
                      : "Tebrikler! Verileriniz güvende"}
                  </Text>
                </View>
              </View>
              {syncing ? (
                <ActivityIndicator
                  color={
                    userContentState.hasUnsyncedChanges ? "#ef4444" : "#10b981"
                  }
                  size="small"
                />
              ) : (
                <IconSymbol
                  family="Ionicons"
                  name={
                    userContentState.hasUnsyncedChanges
                      ? "play-circle"
                      : "checkmark-done-circle"
                  }
                  size={28}
                  color={
                    userContentState.hasUnsyncedChanges ? "#ef4444" : "#10b981"
                  }
                />
              )}
            </TouchableOpacity>
          </View>
        )}

        <View style={[styles.headerContainer, { alignItems: "center" }]}>
          <TouchableOpacity
            onPress={() => router.push("../screens/Profile/Favorites")}
            style={{
              width: "90%",
              backgroundColor: "#1e293b",
              padding: 12,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: "#334155",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.2,
              shadowRadius: 3,
              elevation: 4,
            }}
            activeOpacity={0.8}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 15,
              }}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
              >
                <IconSymbol
                  family="Ionicons"
                  name="heart"
                  size={24}
                  color="#ef4444"
                />
                <Text
                  style={{ fontSize: 18, fontWeight: "bold", color: "#7495e2" }}
                >
                  Favorilerim
                </Text>
              </View>
              <IconSymbol
                family="Ionicons"
                name="chevron-forward"
                size={20}
                color="#7495e2"
              />
            </View>

            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                backgroundColor: "#0F172A",
                padding: 6,
                borderRadius: 15,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: 10,
                  flex: 1,
                }}
              >
                <Text style={{ color: "#94A3B8", fontSize: 11, marginTop: 4 }}>
                  Sure
                </Text>
                <Text
                  style={{ color: "#50c7ff", fontSize: 18, fontWeight: "bold" }}
                >
                  {stats.suraCount}
                </Text>
              </View>
              <View
                style={{ width: 1, backgroundColor: "#1E293B", height: "100%" }}
              />
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: 10,
                  flex: 1,
                }}
              >
                <Text style={{ color: "#94A3B8", fontSize: 11, marginTop: 4 }}>
                  Ayet
                </Text>
                <Text
                  style={{ color: "#10b981", fontSize: 18, fontWeight: "bold" }}
                >
                  {stats.ayahCount}
                </Text>
              </View>
              <View
                style={{ width: 1, backgroundColor: "#1E293B", height: "100%" }}
              />
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: 10,
                  flex: 1,
                }}
              >
                <Text style={{ color: "#94A3B8", fontSize: 11, marginTop: 4 }}>
                  Sohbet
                </Text>
                <Text
                  style={{ color: "#f59e0b", fontSize: 18, fontWeight: "bold" }}
                >
                  {stats.aiCount}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>

        <View style={{ alignItems: "center" }}>
          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={handleLogout}
            activeOpacity={0.7}
          >
            <IconSymbol
              family="AntDesign"
              name="logout"
              size={24}
              color="#94a3b8b0"
            />
            <Text
              style={{ color: "#ff3a3a", fontSize: 16, fontWeight: "bold" }}
            >
              Çıkış Yap
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

export default ProfilScreen;

const styles = StyleSheet.create({
  header: {
    width: "100%",
    height: 200,
    paddingTop: 50,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    backgroundColor: "#1e293bc7",
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: "#000",
    shadowOpacity: 1,
    shadowRadius: 3.84,
    elevation: 10,
    marginBottom: 20,
  },
  avatarCircle: {
    justifyContent: "center",
    alignItems: "center",
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#7495e2",
  },
  headerContainer: {
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    paddingVertical: 15,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#7495e2",
    textAlign: "center",
  },
  logoutBtn: {
    width: "90%",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 15,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: "#1e293b",
    borderWidth: 1,
    borderColor: "#334155",
  },
});
