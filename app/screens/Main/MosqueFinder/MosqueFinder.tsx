import IconSymbol from "@/components/IconSymbol";
import { useWorship } from "@/context/WorshipContext";
import { router } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import React, { useEffect, useState } from "react";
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

// Renk Sabitleri

interface Mosque {
  place_id: string;
  name: string;
  vicinity: string;
  geometry: { location: { lat: number; lng: number } };
}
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
// Haritadaki mavi yuvarlak marker
const MosqueMarker = ({theme}: any) => {
  const styles = getStyles(theme);
  return (
  <View style={styles.markerContainer}>
    <View style={styles.markerBubble}>
      <IconSymbol
        family="FontAwesome5"
        name="mosque"
        size={12}
        color={theme.success}
      />
    </View>
    <View style={styles.markerTail} />
  </View>
  );
};

export default function MosqueFinder() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { worshipState } = useWorship();
  const [mosques, setMosques] = useState<Mosque[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Mosque | null>(null);

  const fetchNearbyMosques = async (lat: number, lng: number) => {
    try {
      const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=3000&type=mosque&key=${GOOGLE_API_KEY}`;
      const response = await fetch(url);
      const data = await response.json();
      setMosques(data.results || []);
    } catch (error) {
      console.error("Camiler alınamadı:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (worshipState.lastKnownLocation) {
      fetchNearbyMosques(
        worshipState.lastKnownLocation.lat,
        worshipState.lastKnownLocation.lng,
      );
    }
  }, [worshipState.lastKnownLocation]);

  const openDirections = (mosque: Mosque) => {
    const { lat, lng } = mosque.geometry.location;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&destination_place_id=${mosque.place_id}`;
    Linking.openURL(url);
  };

  if (!worshipState.lastKnownLocation) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.ui.level1} />
        <Text allowFontScaling={false} style={styles.loadingText}>
          Konum bekleniyor...
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          paddingHorizontal: 15,
          paddingVertical: 5,
          gap: 8,
        }}
      >
        <TouchableOpacity onPress={router.back}>
          <IconSymbol
            family="MaterialCommunityIcons"
            name="keyboard-backspace"
            size={32}
            color={theme.success}
          />
        </TouchableOpacity>
        <Text
          allowFontScaling={false}
          style={{ color: theme.success, fontSize: 18, fontWeight: "500" }}
        >
          Yakınındaki Camiler
        </Text>
        <IconSymbol
          family="FontAwesome5"
          name="map-marked-alt"
          size={22}
          color={theme.success}
        />
      </View>
      <View
        style={{ flex: 19, margin: 10, borderRadius: 20, overflow: "hidden" }}
      >
        <MapView
          style={styles.map}
          region={{
            latitude: worshipState.lastKnownLocation.lat,
            longitude: worshipState.lastKnownLocation.lng,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
          }}
          customMapStyle={customDarkMapStyle} // 2. Buraya prop olarak ekle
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
              onPress={() => setSelected(mosque)}
            >
              <MosqueMarker theme={theme} />
              <Callout onPress={() => openDirections(mosque)}>
                <View style={styles.callout}>
                  <View style={styles.calloutHeader}>
                    <IconSymbol
                      family="FontAwesome5"
                      name="mosque"
                      size={16}
                      color={theme.ui.level1}
                    />
                    <Text allowFontScaling={false} style={styles.calloutName}>
                      {mosque.name}
                    </Text>
                  </View>
                  <Text allowFontScaling={false} style={styles.calloutAddress}>
                    {mosque.vicinity}
                  </Text>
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
      </View>

      {loading && (
        <View style={styles.loadingBadge}>
          <ActivityIndicator size="small" color={"white"} />
          <Text allowFontScaling={false} style={styles.loadingBadgeText}>
            Camiler aranıyor...
          </Text>
        </View>
      )}

      {!loading && mosques.length > 0 && (
        <View style={styles.bottomSheet}>
          <Text allowFontScaling={false} style={styles.bottomSheetTitle}>
            Yakınındaki Camiler ({mosques.length})
          </Text>
          <FlatList
            data={mosques.slice(0, 10)}
            keyExtractor={(item) => item.place_id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.mosqueCard,
                  selected?.place_id === item.place_id &&
                    styles.mosqueCardSelected,
                ]}
                onPress={() => setSelected(item)}
                activeOpacity={0.8}
              >
                <View style={styles.cardIconWrapper}>
                  <IconSymbol
                    family="FontAwesome5"
                    name="mosque"
                    size={20}
                    color={theme.success}
                  />
                </View>
                <Text
                  allowFontScaling={false}
                  style={styles.cardName}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={styles.cardAddress}
                  numberOfLines={1}
                >
                  {item.vicinity}
                </Text>
                <TouchableOpacity
                  style={styles.dirButton}
                  onPress={() => openDirections(item)}
                >
                  <Text allowFontScaling={false} style={styles.dirButtonText}>
                    Yol Tarifi ➔
                  </Text>
                </TouchableOpacity>
              </TouchableOpacity>
            )}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const getStyles = (theme: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.ui.level1 },
  map: { flex: 1 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  loadingText: { color: "#666", fontSize: 14 },

  // Marker
  markerContainer: {},
  markerBubble: {
    width: 27,
    height: 27,
    borderRadius: 22,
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
  },

  // Callout
  callout: { padding: 10, width: 180 },
  calloutHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  calloutName: {
    fontWeight: "bold",
    fontSize: 13,
    flex: 1,
    color: theme.ui.level1,
  },
  calloutAddress: { fontSize: 11, color: "#666", marginTop: 4 },
  calloutButton: {
    marginTop: 8,
    backgroundColor: theme.ui.level2,
    padding: 6,
    borderRadius: 6,
  },
  calloutButtonText: {
    color: "white",
    textAlign: "center",
    fontSize: 11,
    fontWeight: "600",
  },

  // Loading badge
  loadingBadge: {
    position: "absolute",
    backgroundColor: "#3e5791d8",
    top: 100,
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

  // Bottom sheet
  bottomSheet: {
    backgroundColor: theme.ui.level1,
    paddingTop: 10,
    paddingBottom: 25,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
  },

  bottomSheetTitle: {
    fontSize: 12,
    fontWeight: "bold",
    color: theme.success,
    paddingHorizontal: 20,
    marginBottom: 12,
    textTransform: "uppercase",
  },
  listContent: { paddingHorizontal: 16, gap: 12 },

  // Mosque card
  mosqueCard: {
    width: 160,
    backgroundColor: theme.ui.level2,
    borderRadius: 16,
    padding: 14,
    gap: 4,
  },
  mosqueCardSelected: {
    borderWidth: 1.5,
    borderColor: theme.success,
  },
  cardIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.ui.level1,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 6,
  },
  cardName: { fontSize: 13, fontWeight: "bold", color: "white" },
  cardAddress: { fontSize: 11, color: "#cbd5e1" },
  dirButton: {
    marginTop: 8,
    backgroundColor: theme.success,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
  },
  dirButtonText: { color: theme.ui.level1, fontSize: 11, fontWeight: "bold" },
});
