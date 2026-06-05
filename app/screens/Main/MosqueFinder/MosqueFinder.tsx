import IconSymbol from "@/components/IconSymbol";
import { useWorship } from "@/context/WorshipContext";
import { useTheme } from "@/hooks/useTheme";
import { router } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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

import {
  formatDistance,
  haversineDistance,
  Mosque,
  useMosqueStore,
} from "@/services/mosqueFinderStore";

const FETCH_RADIUS_METERS = 500;
const MIN_SEARCH_MOVE_METERS = 100;
const INITIAL_VISIBLE_RADIUS_METERS = 500;
const METERS_PER_LATITUDE_DEGREE = 111320;

type Coordinate = {
  latitude: number;
  longitude: number;
};

function getRegionForRadius(center: Coordinate, radiusMeters: number) {
  const diameterMeters = radiusMeters * 2;
  const latitudeDelta = diameterMeters / METERS_PER_LATITUDE_DEGREE;
  const latitudeRad = (center.latitude * Math.PI) / 180;
  const longitudeScale = Math.max(Math.cos(latitudeRad), 0.25);

  return {
    ...center,
    latitudeDelta,
    longitudeDelta: latitudeDelta / longitudeScale,
  };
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

const MosqueMarker = React.memo(function MosqueMarker({
  theme,
  selected,
}: {
  theme: any;
  selected: boolean;
}) {
    const styles = getStyles(theme);

    return (
      <View style={styles.markerContainer}>
        <View
          style={[
            styles.markerBubble,
            selected && {
              borderColor: theme.success,
              backgroundColor: theme.success + "33",
            },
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
});

export default function MosqueFinder() {
  const theme = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);
  const {
    worshipState,
    loading: worshipLoading,
    refreshLocation,
  } = useWorship();
  const mapRef = useRef<MapView>(null);
  const lastSearchCenterRef = useRef<Coordinate | null>(null);

  const [userCenter, setUserCenter] = useState<Coordinate | null>(null);
  const [selected, setSelected] = useState<Mosque | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [refreshingLocation, setRefreshingLocation] = useState(false);

  const mosques = useMosqueStore((state) => state.mosques);
  const cacheHydrated = useMosqueStore((state) => state.hydrated);
  const loading = useMosqueStore((state) => state.loading);
  const fetchError = useMosqueStore((state) => state.error);
  const fetchMosquesAround = useMosqueStore((state) => state.fetchMosquesAround);
  const clearError = useMosqueStore((state) => state.clearError);

  const visibleMosques = useMemo(() => {
    if (!userCenter) return [];

    return mosques
      .map((mosque) => ({
        ...mosque,
        distance: haversineDistance(
          userCenter.latitude,
          userCenter.longitude,
          mosque.latitude,
          mosque.longitude,
        ),
      }))
      .filter((mosque) => mosque.distance <= FETCH_RADIUS_METERS)
      .sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
  }, [mosques, userCenter]);

  const nearest = visibleMosques[0] ?? null;

  const fetchMosquesIfNeeded = useCallback(
    async (center: Coordinate, force = false) => {
      const lastSearchCenter = lastSearchCenterRef.current;

      if (!force && lastSearchCenter) {
        const movement = haversineDistance(
          lastSearchCenter.latitude,
          lastSearchCenter.longitude,
          center.latitude,
          center.longitude,
        );

        if (movement < MIN_SEARCH_MOVE_METERS) {
          return;
        }
      }

      lastSearchCenterRef.current = center;
      await fetchMosquesAround(center, FETCH_RADIUS_METERS);
    },
    [fetchMosquesAround],
  );

  const centerFromStoredLocation = useCallback((): Coordinate | null => {
    const storedLocation = worshipState.lastKnownLocation;
    if (!storedLocation) return null;

    return {
      latitude: storedLocation.lat,
      longitude: storedLocation.lng,
    };
  }, [worshipState.lastKnownLocation]);

  const loadMosquesFromStoredLocation = useCallback(async () => {
    const center = centerFromStoredLocation();

    if (!cacheHydrated) {
      return;
    }

    if (!center) {
      if (!worshipLoading) {
        setLocationError(
          "Kayıtlı konum bulunamadı. Ayarlardan konumu güncelleyip tekrar deneyin.",
        );
      }
      return;
    }

    setLocationError(null);
    clearError();
    setUserCenter(center);
    mapRef.current?.animateToRegion(
      getRegionForRadius(center, INITIAL_VISIBLE_RADIUS_METERS),
      350,
    );
    await fetchMosquesIfNeeded(center);
  }, [
    centerFromStoredLocation,
    cacheHydrated,
    clearError,
    fetchMosquesIfNeeded,
    worshipLoading,
  ]);

  const requestCurrentLocation = useCallback(async () => {
    setRefreshingLocation(true);
    setLocationError(null);
    clearError();

    try {
      const result = await refreshLocation();
      if (!result.success) {
        throw new Error(result.error ?? "Konum güncellenemedi.");
      }
    } catch (error) {
      console.error("Konum alınamadı:", error);
      setLocationError(
        error instanceof Error
          ? error.message
          : "Konum alınırken bir sorun oluştu.",
      );
    } finally {
      setRefreshingLocation(false);
    }
  }, [clearError, refreshLocation]);

  useEffect(() => {
    loadMosquesFromStoredLocation();
  }, [loadMosquesFromStoredLocation]);

  useEffect(() => {
    if (!nearest) {
      setSelected(null);
      return;
    }

    if (!selected || !visibleMosques.some((mosque) => mosque.id === selected.id)) {
      setSelected(nearest);
    }
  }, [nearest, selected, visibleMosques]);

  const handleSelect = useCallback((mosque: Mosque) => {
    setSelected(mosque);
    mapRef.current?.animateToRegion(
      {
        latitude: mosque.latitude,
        longitude: mosque.longitude,
        latitudeDelta: 0.008,
        longitudeDelta: 0.008,
      },
      450,
    );
  }, []);

  const openDirections = useCallback((mosque: Mosque) => {
    const destination = `${mosque.latitude},${mosque.longitude}`;
    Linking.openURL(
      `https://www.google.com/maps/dir/?api=1&destination=${destination}`,
    );
  }, []);

  const retryFetch = useCallback(() => {
    if (userCenter) {
      fetchMosquesIfNeeded(userCenter, true);
    } else {
      requestCurrentLocation();
    }
  }, [fetchMosquesIfNeeded, requestCurrentLocation, userCenter]);

  const markers = useMemo(
    () =>
      visibleMosques.map((mosque) => (
        <Marker
          key={mosque.id}
          coordinate={{
            latitude: mosque.latitude,
            longitude: mosque.longitude,
          }}
          onPress={() => handleSelect(mosque)}
        >
          <MosqueMarker theme={theme} selected={selected?.id === mosque.id} />
          <Callout onPress={() => openDirections(mosque)}>
            <View style={styles.callout}>
              <View style={styles.calloutHeader}>
                <IconSymbol
                  family="FontAwesome5"
                  name="mosque"
                  size={14}
                  color={theme.ui.level1}
                />
                <Text
                  allowFontScaling={false}
                  style={styles.calloutName}
                  numberOfLines={2}
                >
                  {mosque.name}
                </Text>
              </View>
              <Text
                allowFontScaling={false}
                style={styles.calloutAddress}
                numberOfLines={2}
              >
                {mosque.address}
              </Text>
              {mosque.distance !== undefined && (
                <Text allowFontScaling={false} style={styles.calloutDist}>
                  {formatDistance(mosque.distance)}
                </Text>
              )}
              <View style={styles.calloutButton}>
                <Text
                  allowFontScaling={false}
                  style={styles.calloutButtonText}
                >
                  Yol Tarifi Al
                </Text>
              </View>
            </View>
          </Callout>
        </Marker>
      )),
    [
      handleSelect,
      openDirections,
      selected?.id,
      styles,
      theme,
      visibleMosques,
    ],
  );

  if (locationError) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={router.back} style={styles.backBtn}>
            <IconSymbol
              family="Ionicons"
              name="arrow-back"
              size={20}
              color={theme.success}
            />
          </TouchableOpacity>
          <Text allowFontScaling={false} style={styles.headerTitle}>
            Yakınındaki Camiler
          </Text>
          <View style={styles.backBtn} />
        </View>
        <View style={styles.center}>
          <IconSymbol
            family="Ionicons"
            name="location-outline"
            size={34}
            color={theme.warning}
          />
          <Text allowFontScaling={false} style={styles.emptyText}>
            {locationError}
          </Text>
          <TouchableOpacity style={styles.retryBtn} onPress={requestCurrentLocation}>
            <Text allowFontScaling={false} style={styles.retryBtnText}>
              Konumu Güncelle
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (worshipLoading || !cacheHydrated || !userCenter) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.success} />
        <Text allowFontScaling={false} style={styles.loadingText}>
          Konum alınıyor...
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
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
          <Text allowFontScaling={false} style={styles.headerSub}>
            {nearest
              ? `En yakın: ${formatDistance(nearest.distance ?? 0)}`
              : "Konumunun 500 m çevresi"}
          </Text>
        </View>

        <TouchableOpacity style={styles.backBtn} onPress={requestCurrentLocation}>
          {refreshingLocation ? (
            <ActivityIndicator size="small" color={theme.success} />
          ) : (
            <IconSymbol
              family="Ionicons"
              name="locate"
              size={19}
              color={theme.success}
            />
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.mapWrapper}>
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={{
            ...getRegionForRadius(userCenter, INITIAL_VISIBLE_RADIUS_METERS),
          }}
          customMapStyle={customDarkMapStyle}
          showsUserLocation
          showsMyLocationButton
        >
          {markers}
        </MapView>

        {loading && (
          <View style={styles.loadingBadge}>
            <ActivityIndicator size="small" color={theme.ui.level1} />
            <Text allowFontScaling={false} style={styles.loadingBadgeText}>
              Camiler aranıyor...
            </Text>
          </View>
        )}
      </View>

      {!loading && visibleMosques.length === 0 && (
        <View style={styles.emptySheet}>
          <IconSymbol
            family="Ionicons"
            name={fetchError ? "warning-outline" : "location-outline"}
            size={28}
            color={fetchError ? theme.warning : theme.text.level4}
          />
          <Text
            allowFontScaling={false}
            style={[styles.emptyText, fetchError && { color: theme.warning }]}
          >
            {fetchError ?? "500 m içinde cami bulunamadı."}
          </Text>
          <TouchableOpacity style={styles.retryBtn} onPress={retryFetch}>
            <Text allowFontScaling={false} style={styles.retryBtnText}>
              Tekrar Dene
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {!loading && visibleMosques.length > 0 && (
        <View style={styles.bottomSheet}>
          <View style={styles.handleBar} />

          <Text allowFontScaling={false} style={styles.bottomSheetTitle}>
            {visibleMosques.length} Cami Bulundu
          </Text>

          <FlatList
            data={visibleMosques.slice(0, 20)}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            renderItem={({ item, index }) => {
              const isSelected = selected?.id === item.id;

              return (
                <TouchableOpacity
                  style={[
                    styles.mosqueCard,
                    isSelected && styles.mosqueCardSelected,
                  ]}
                  onPress={() => handleSelect(item)}
                  activeOpacity={0.82}
                >
                  <View style={styles.cardTopRow}>
                    <View
                      style={[
                        styles.rankBadge,
                        {
                          backgroundColor:
                            index === 0 ? theme.success : theme.ui.level3,
                        },
                      ]}
                    >
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.rankText,
                          {
                            color:
                              index === 0
                                ? theme.ui.level1
                                : theme.text.level3,
                          },
                        ]}
                      >
                        #{index + 1}
                      </Text>
                    </View>

                    {item.distance !== undefined && (
                      <View style={styles.distBadge}>
                        <IconSymbol
                          family="Ionicons"
                          name="navigate"
                          size={9}
                          color={theme.success}
                        />
                        <Text
                          allowFontScaling={false}
                          style={[styles.distText, { color: theme.success }]}
                        >
                          {formatDistance(item.distance)}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View
                    style={[
                      styles.cardIconWrapper,
                      isSelected && { backgroundColor: theme.success + "22" },
                    ]}
                  >
                    <IconSymbol
                      family="FontAwesome5"
                      name="mosque"
                      size={20}
                      color={isSelected ? theme.success : theme.text.level3}
                    />
                  </View>

                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.cardName,
                      isSelected && { color: theme.success },
                    ]}
                    numberOfLines={1}
                  >
                    {item.name}
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={styles.cardAddress}
                    numberOfLines={2}
                  >
                    {item.address}
                  </Text>

                  <TouchableOpacity
                    style={[
                      styles.dirButton,
                      {
                        backgroundColor: isSelected
                          ? theme.success
                          : theme.ui.level3,
                      },
                    ]}
                    onPress={() => openDirections(item)}
                  >
                    <IconSymbol
                      family="Ionicons"
                      name="navigate-circle"
                      size={13}
                      color={isSelected ? theme.ui.level1 : theme.text.level3}
                    />
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.dirButtonText,
                        {
                          color: isSelected
                            ? theme.ui.level1
                            : theme.text.level3,
                        },
                      ]}
                    >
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

const getStyles = (theme: any) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.ui.level1 },
    center: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 28,
      backgroundColor: theme.ui.level1,
    },
    loadingText: { color: theme.text.level3, fontSize: 14 },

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

    mapWrapper: {
      flex: 1,
      marginHorizontal: 10,
      borderRadius: 20,
      overflow: "hidden",
    },
    map: { flex: 1 },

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

    callout: { padding: 10, width: 190 },
    calloutHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
    calloutName: {
      fontWeight: "bold",
      fontSize: 13,
      flex: 1,
      color: theme.ui.level1,
    },
    calloutAddress: { fontSize: 11, color: "#666", marginTop: 4 },
    calloutDist: {
      fontSize: 11,
      color: "#3e5791",
      marginTop: 3,
      fontWeight: "600",
    },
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

    loadingBadge: {
      position: "absolute",
      backgroundColor: theme.success + "dd",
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
    loadingBadgeText: {
      fontSize: 12,
      color: theme.ui.level1,
      fontWeight: "700",
    },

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
    emptyText: {
      color: theme.text.level4,
      fontSize: 13,
      textAlign: "center",
      lineHeight: 19,
    },
    retryBtn: {
      marginTop: 4,
      backgroundColor: theme.ui.level3,
      paddingHorizontal: 20,
      paddingVertical: 8,
      borderRadius: 10,
    },
    retryBtnText: {
      color: theme.text.level2,
      fontSize: 13,
      fontWeight: "700",
    },
  });
