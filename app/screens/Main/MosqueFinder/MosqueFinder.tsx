import IconSymbol from "@/components/IconSymbol";
import { useWorship } from "@/context/WorshipContext";
import { router } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Callout, Marker } from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";

const GOOGLE_API_KEY = "AIzaSyAAYuT9Vd0s-Hwjff7XoeMRsbo9h4aDzEA";

/* ─── Types ────────────────────────────────────────────────────── */
interface Mosque {
  place_id: string;
  name: string;
  vicinity: string;
  geometry: { location: { lat: number; lng: number } };
  distance?: number; // metre cinsinden
}

/* ─── Haversine distance (metre) ───────────────────────────────── */
function haversine(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000; // metre
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistance(m: number): string {
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(1)} km`;
}

/* ─── Custom map style ─────────────────────────────────────────── */
const customDarkMapStyle = [
  { elementType: "geometry", stylers: [{ color: "#1d2c4e" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#cbd5e1" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#1d2c4e" }] },
  {
    featureType: "landscape.natural",
    elementType: "geometry",
    stylers: [{ color: "#17233d" }],
  },
  {
    featureType: "poi",
    elementType: "geometry",
    stylers: [{ color: "#283d6a" }],
  },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{ color: "#cbd5e1" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry.fill",
    stylers: [{ color: "#1c3842" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#3e5791" }],
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{ color: "#ffffff" }],
  },
  {
    featureType: "road",
    elementType: "labels.text.stroke",
    stylers: [{ color: "#1d2c4e" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#4b6b9e" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry.stroke",
    stylers: [{ color: "#3e5791" }],
  },
  {
    featureType: "road.arterial",
    elementType: "geometry",
    stylers: [{ color: "#374d82" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#0a101f" }],
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#515c6d" }],
  },
];

/* ─── Marker component ─────────────────────────────────────────── */
const MosqueMarker = ({ theme, selected }: { theme: any; selected: boolean }) => {
  const styles = getStyles(theme);
  return (
    <View style={styles.markerContainer}>
      <View
        style={[
          styles.markerBubble,
          selected && { borderColor: theme.success, backgroundColor: theme.success + "33" },
        ]}
      >
        <IconSymbol
          family="FontAwesome5"
          name="mosque"
          size={12}
          color={theme.success}
        />
      </View>
      <View
        style={[
          styles.markerTail,
          selected && { borderTopColor: theme.success },
        ]}
      />
    </View>
  );
};

/* ─── Main Screen ──────────────────────────────────────────────── */
export default function MosqueFinder() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { worshipState } = useWorship();
  const mapRef = useRef<MapView>(null);

  const [mosques, setMosques] = useState<Mosque[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Mosque | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  /* ── Fetch ── */
  const fetchNearbyMosques = async (lat: number, lng: number) => {
    try {
      setLoading(true);
      setFetchError(null);

      // keyword=cami: Türkiye'deki camiler her zaman type=mosque ile eşleşmeyebilir
      const url =
        `https://maps.googleapis.com/maps/api/place/nearbysearch/json` +
        `?location=${lat},${lng}` +
        `&radius=5000` +
        `&keyword=cami%7Cmosque` +
        `&type=place_of_worship` +
        `&key=${GOOGLE_API_KEY}`;

      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();

      if (data.status === "REQUEST_DENIED") {
        throw new Error(data.error_message ?? "API anahtarı reddedildi.");
      }
      if (data.status === "OVER_QUERY_LIMIT") {
        throw new Error("API sorgu limiti aşıldı.");
      }
      if (data.status === "ZERO_RESULTS" || !data.results?.length) {
        setMosques([]);
        setLoading(false);
        return;
      }
      if (data.status !== "OK") {
        throw new Error(data.error_message ?? `Beklenmeyen durum: ${data.status}`);
      }

      const withDistance: Mosque[] = data.results.map((m: Mosque) => ({
        ...m,
        distance: haversine(lat, lng, m.geometry.location.lat, m.geometry.location.lng),
      }));
      withDistance.sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));

      setMosques(withDistance);
      if (withDistance.length > 0) setSelected(withDistance[0]);
    } catch (err: any) {
      console.error("Camiler alınamadı:", err);
      setFetchError(err?.message ?? "Camiler yüklenemedi.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (worshipState.lastKnownLocation) {
      fetchNearbyMosques(
        worshipState.lastKnownLocation.lat,
        worshipState.lastKnownLocation.lng
      );
    }
  }, [worshipState.lastKnownLocation]);

  /* ── Cami seçilince haritayı odakla ── */
  const handleSelect = (mosque: Mosque) => {
    setSelected(mosque);
    mapRef.current?.animateToRegion(
      {
        latitude: mosque.geometry.location.lat,
        longitude: mosque.geometry.location.lng,
        latitudeDelta: 0.008,
        longitudeDelta: 0.008,
      },
      500
    );
  };

  /* ── Yol tarifi ── */
  const openDirections = (mosque: Mosque) => {
    const { lat, lng } = mosque.geometry.location;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&destination_place_id=${mosque.place_id}`;
    Linking.openURL(url);
  };

  /* ── En yakın cami özeti ── */
  const nearest = useMemo(() => mosques[0] ?? null, [mosques]);

  if (!worshipState.lastKnownLocation) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.success} />
        <Text allowFontScaling={false} style={styles.loadingText}>
          Konum bekleniyor...
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={router.back} style={styles.backBtn}>
          <IconSymbol
            family="Ionicons"
            name="arrow-back"
            size={20}
            color={theme.success}
          />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text allowFontScaling={false} style={styles.headerTitle}>
            Yakınındaki Camiler
          </Text>
          {nearest && (
            <Text allowFontScaling={false} style={styles.headerSub}>
              En yakın: {formatDistance(nearest.distance!)} uzakta
            </Text>
          )}
        </View>

        <View style={styles.backBtn}>
          <IconSymbol
            family="FontAwesome5"
            name="map-marked-alt"
            size={18}
            color={theme.success}
          />
        </View>
      </View>

      {/* ── Map ── */}
      <View style={styles.mapWrapper}>
        <MapView
          ref={mapRef}
          style={styles.map}
          region={{
            latitude: worshipState.lastKnownLocation.lat,
            longitude: worshipState.lastKnownLocation.lng,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
          }}
          customMapStyle={customDarkMapStyle}
          showsUserLocation
          showsMyLocationButton
        >
          {mosques.map((mosque) => (
            <Marker
              key={mosque.place_id}
              coordinate={{
                latitude: mosque.geometry.location.lat,
                longitude: mosque.geometry.location.lng,
              }}
              onPress={() => handleSelect(mosque)}
            >
              <MosqueMarker
                theme={theme}
                selected={selected?.place_id === mosque.place_id}
              />
              <Callout onPress={() => openDirections(mosque)}>
                <View style={styles.callout}>
                  <View style={styles.calloutHeader}>
                    <IconSymbol
                      family="FontAwesome5"
                      name="mosque"
                      size={14}
                      color={theme.ui.level1}
                    />
                    <Text allowFontScaling={false} style={styles.calloutName}>
                      {mosque.name}
                    </Text>
                  </View>
                  <Text allowFontScaling={false} style={styles.calloutAddress}>
                    {mosque.vicinity}
                  </Text>
                  {mosque.distance !== undefined && (
                    <Text allowFontScaling={false} style={styles.calloutDist}>
                      📍 {formatDistance(mosque.distance)}
                    </Text>
                  )}
                  <View style={styles.calloutButton}>
                    <Text
                      allowFontScaling={false}
                      style={styles.calloutButtonText}
                    >
                      Yol Tarifi Al ➔
                    </Text>
                  </View>
                </View>
              </Callout>
            </Marker>
          ))}
        </MapView>

        {/* Loading overlay */}
        {loading && (
          <View style={styles.loadingBadge}>
            <ActivityIndicator size="small" color="white" />
            <Text allowFontScaling={false} style={styles.loadingBadgeText}>
              Camiler aranıyor...
            </Text>
          </View>
        )}
      </View>

      {/* ── Hata / Boş durum ── */}
      {!loading && (fetchError || mosques.length === 0) && (
        <View style={styles.emptySheet}>
          <IconSymbol
            family="Ionicons"
            name={fetchError ? "warning-outline" : "location-outline"}
            size={28}
            color={fetchError ? theme.warning : theme.text.level4}
          />
          <Text allowFontScaling={false} style={[styles.emptyText, fetchError && { color: theme.warning }]}>
            {fetchError ?? "5 km içinde cami bulunamadı."}
          </Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() =>
              fetchNearbyMosques(
                worshipState.lastKnownLocation!.lat,
                worshipState.lastKnownLocation!.lng,
              )
            }
          >
            <Text allowFontScaling={false} style={styles.retryBtnText}>Tekrar Dene</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ── Bottom Sheet ── */}
      {!loading && mosques.length > 0 && (
        <View style={styles.bottomSheet}>
          {/* Handle bar */}
          <View style={styles.handleBar} />

          <Text allowFontScaling={false} style={styles.bottomSheetTitle}>
            {mosques.length} Cami Bulundu
          </Text>

          <FlatList
            data={mosques.slice(0, 15)}
            keyExtractor={(item) => item.place_id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            renderItem={({ item, index }) => {
              const isSelected = selected?.place_id === item.place_id;
              return (
                <TouchableOpacity
                  style={[styles.mosqueCard, isSelected && styles.mosqueCardSelected]}
                  onPress={() => handleSelect(item)}
                  activeOpacity={0.8}
                >
                  {/* Sıra + mesafe */}
                  <View style={styles.cardTopRow}>
                    <View style={[styles.rankBadge, { backgroundColor: index === 0 ? theme.success : theme.ui.level3 }]}>
                      <Text allowFontScaling={false} style={[styles.rankText, { color: index === 0 ? theme.ui.level1 : theme.text.level3 }]}>
                        #{index + 1}
                      </Text>
                    </View>
                    {item.distance !== undefined && (
                      <View style={styles.distBadge}>
                        <IconSymbol family="Ionicons" name="navigate" size={9} color={theme.success} />
                        <Text allowFontScaling={false} style={[styles.distText, { color: theme.success }]}>
                          {formatDistance(item.distance)}
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* İkon */}
                  <View style={[styles.cardIconWrapper, isSelected && { backgroundColor: theme.success + "22" }]}>
                    <IconSymbol
                      family="FontAwesome5"
                      name="mosque"
                      size={20}
                      color={isSelected ? theme.success : theme.text.level3}
                    />
                  </View>

                  <Text allowFontScaling={false} style={[styles.cardName, isSelected && { color: theme.success }]} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text allowFontScaling={false} style={styles.cardAddress} numberOfLines={2}>
                    {item.vicinity}
                  </Text>

                  <TouchableOpacity
                    style={[styles.dirButton, { backgroundColor: isSelected ? theme.success : theme.ui.level3 }]}
                    onPress={() => openDirections(item)}
                  >
                    <IconSymbol family="Ionicons" name="navigate-circle" size={13} color={isSelected ? theme.ui.level1 : theme.text.level3} />
                    <Text allowFontScaling={false} style={[styles.dirButtonText, { color: isSelected ? theme.ui.level1 : theme.text.level3 }]}>
                      Yol Tarifi
                    </Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            }}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

/* ─── Styles ───────────────────────────────────────────────────── */
const getStyles = (theme: any) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.ui.level1 },
    center: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12, backgroundColor: theme.ui.level1 },
    loadingText: { color: theme.text.level3, fontSize: 14 },

    /* Header */
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingTop: 6,
      paddingBottom: 10,
    },
    backBtn: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: theme.ui.level2,
      alignItems: "center",
      justifyContent: "center",
    },
    headerCenter: { alignItems: "center" },
    headerTitle: {
      fontSize: 17,
      fontWeight: "800",
      color: theme.text.level1,
    },
    headerSub: {
      fontSize: 11,
      color: theme.success,
      marginTop: 2,
      fontWeight: "600",
    },

    /* Map */
    mapWrapper: { flex: 1, marginHorizontal: 10, borderRadius: 20, overflow: "hidden" },
    map: { flex: 1 },

    /* Marker */
    markerContainer: {},
    markerBubble: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: theme.ui.level1,
      justifyContent: "center",
      alignItems: "center",
      borderWidth: 2,
      borderColor: theme.success,
      elevation: 6,
    },
    markerTail: {
      width: 0,
      height: 0,
      borderLeftWidth: 6,
      borderRightWidth: 6,
      borderTopWidth: 8,
      borderLeftColor: "transparent",
      borderRightColor: "transparent",
      borderTopColor: theme.ui.level1,
      marginTop: -1,
      alignSelf: "center",
    },

    /* Callout */
    callout: { padding: 10, width: 190 },
    calloutHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
    calloutName: { fontWeight: "bold", fontSize: 13, flex: 1, color: theme.ui.level1 },
    calloutAddress: { fontSize: 11, color: "#666", marginTop: 4 },
    calloutDist: { fontSize: 11, color: "#3e5791", marginTop: 3, fontWeight: "600" },
    calloutButton: {
      marginTop: 8,
      backgroundColor: theme.ui.level2,
      padding: 6,
      borderRadius: 6,
    },
    calloutButtonText: { color: "white", textAlign: "center", fontSize: 11, fontWeight: "600" },

    /* Loading badge */
    loadingBadge: {
      position: "absolute",
      backgroundColor: "#3e5791d8",
      top: 12,
      alignSelf: "center",
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 20,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      elevation: 4,
    },
    loadingBadgeText: { fontSize: 12, color: "white", fontWeight: "500" },

    /* Bottom sheet */
    bottomSheet: {
      backgroundColor: theme.ui.level1,
      paddingTop: 8,
      paddingBottom: 20,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      borderTopWidth: 1,
      borderColor: theme.ui.level3,
    },
    handleBar: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.ui.level4,
      alignSelf: "center",
      marginBottom: 10,
    },
    bottomSheetTitle: {
      fontSize: 12,
      fontWeight: "700",
      color: theme.success,
      paddingHorizontal: 20,
      marginBottom: 10,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    listContent: { paddingHorizontal: 16, gap: 10 },

    /* Mosque card */
    mosqueCard: {
      width: 155,
      backgroundColor: theme.ui.level2,
      borderRadius: 16,
      padding: 12,
      gap: 5,
      borderWidth: 1,
      borderColor: "transparent",
    },
    mosqueCardSelected: {
      borderColor: theme.success,
    },
    cardTopRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    rankBadge: {
      borderRadius: 6,
      paddingHorizontal: 6,
      paddingVertical: 2,
    },
    rankText: { fontSize: 10, fontWeight: "800" },
    distBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
    },
    distText: { fontSize: 10, fontWeight: "700" },
    cardIconWrapper: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: theme.ui.level3,
      justifyContent: "center",
      alignItems: "center",
      marginTop: 2,
    },
    cardName: { fontSize: 12, fontWeight: "700", color: theme.text.level1 },
    cardAddress: { fontSize: 10, color: theme.text.level4, lineHeight: 14 },
    dirButton: {
      marginTop: 6,
      paddingVertical: 7,
      borderRadius: 10,
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "center",
      gap: 5,
    },
    dirButtonText: { fontSize: 11, fontWeight: "700" },

    emptySheet: {
      backgroundColor: theme.ui.level1,
      paddingVertical: 24,
      paddingHorizontal: 20,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      borderTopWidth: 1,
      borderColor: theme.ui.level3,
      alignItems: "center",
      gap: 10,
    },
    emptyText: { color: theme.text.level4, fontSize: 13, textAlign: "center" },
    retryBtn: {
      marginTop: 4,
      backgroundColor: theme.ui.level3,
      paddingHorizontal: 20,
      paddingVertical: 8,
      borderRadius: 10,
    },
    retryBtnText: { color: theme.text.level2, fontSize: 13, fontWeight: "700" },
  });
