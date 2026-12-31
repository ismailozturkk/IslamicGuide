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
import { WebView } from "react-native-webview";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  formatDistance,
  haversineDistance,
  Mosque,
  useMosqueStore,
} from "@/services/mosqueFinderStore";

const RADIUS_OPTIONS = [500, 1000, 2000, 5000];
const radiusLabel = (meters: number) =>
  meters < 1000 ? `${meters} m` : `${meters / 1000} km`;
const MIN_SEARCH_MOVE_METERS = 100;
const INITIAL_ZOOM = 15;

type Coordinate = {
  latitude: number;
  longitude: number;
};

// Anahtarsız, ücretsiz harita: WebView içinde Leaflet + OpenFreeMap koyu stili
// (CARTO artık anahtar istiyor ve haritaya "API KEY REQUIRED" basıyor). WebGL yoksa
// OpenStreetMap karoları koyulaştırılarak kullanılır. Marker/seçim/yol
// tarifi RN ile postMessage + injectJavaScript üzerinden iki yönlü konuşur.
function buildLeafletHtml(accent: string): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<link rel="stylesheet" href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" />
<script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
<script src="https://unpkg.com/@maplibre/maplibre-gl-leaflet@0.0.22/leaflet-maplibre-gl.js"></script>
<style>
  html, body, #map { margin: 0; padding: 0; height: 100%; width: 100%; background: #0a101f; }
  .leaflet-container { background: #0a101f; }
  .osm-dark { filter: invert(1) hue-rotate(180deg) brightness(0.8) contrast(0.9); }
  .mq { display: flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: 50%; background: #0f172a; border: 2px solid ${accent}; font-size: 15px; box-shadow: 0 2px 6px rgba(0,0,0,0.5); }
  .mq.sel { background: ${accent}; transform: scale(1.18); border-color: #ffffff; }
  .leaflet-popup-content-wrapper { background: #0f172a; color: #e2e8f0; border-radius: 12px; }
  .leaflet-popup-content { margin: 10px 12px; }
  .leaflet-popup-tip { background: #0f172a; }
  .pp { width: 190px; font-family: -apple-system, Roboto, sans-serif; }
  .pp h4 { margin: 0 0 4px; font-size: 13px; color: #ffffff; }
  .pp p { margin: 0 0 6px; font-size: 11px; color: #94a3b8; }
  .pp .d { font-size: 11px; color: ${accent}; font-weight: 700; margin-bottom: 8px; }
  .pp button { width: 100%; background: ${accent}; color: #06281d; border: none; border-radius: 8px; padding: 7px; font-size: 12px; font-weight: 700; }
  .leaflet-control-attribution { font-size: 9px; background: rgba(15,23,42,0.7); color: #94a3b8; }
  .leaflet-control-attribution a { color: #cbd5e1; }
</style>
</head>
<body>
<div id="map"></div>
<script>
  var map = L.map('map', { zoomControl: false, attributionControl: true }).setView([0, 0], ${INITIAL_ZOOM});
  function hasWebGL() {
    try {
      var c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch (e) { return false; }
  }
  function addRasterMap() {
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, className: 'osm-dark', attribution: '&copy; OpenStreetMap'
    }).addTo(map);
  }
  try {
    if (!L.maplibreGL || !hasWebGL()) throw new Error('no-webgl');
    L.maplibreGL({ style: 'https://tiles.openfreemap.org/styles/dark' }).addTo(map);
    map.attributionControl.addAttribution('OpenFreeMap &copy; OpenMapTiles &copy; OpenStreetMap');
  } catch (e) { addRasterMap(); }

  var markers = {};
  var userMarker = null;
  var fitRadius = 0;

  function send(obj) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(obj));
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function fmtDist(d) {
    if (d == null) return '';
    return d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km';
  }
  function buildIcon(sel) {
    return L.divIcon({
      className: '',
      html: '<div class="mq' + (sel ? ' sel' : '') + '">🕌</div>',
      iconSize: [30, 30], iconAnchor: [15, 15], popupAnchor: [0, -16]
    });
  }

  window.__setData = function (data) {
    if (data.user) {
      var ll = [data.user.lat, data.user.lng];
      if (!userMarker) {
        userMarker = L.circleMarker(ll, { radius: 6, color: '#ffffff', weight: 2, fillColor: '#3b82f6', fillOpacity: 1 }).addTo(map);
      } else {
        userMarker.setLatLng(ll);
      }
      // İlk açılışta ve yarıçap değişince arama alanının tamamı görünür.
      if (fitRadius !== data.radius) {
        map.fitBounds(L.latLng(ll).toBounds(data.radius * 2), { animate: false });
        fitRadius = data.radius;
      }
    }
    for (var k in markers) { map.removeLayer(markers[k]); }
    markers = {};
    (data.mosques || []).forEach(function (m) {
      var mk = L.marker([m.lat, m.lng], { icon: buildIcon(data.selectedId === m.id) }).addTo(map);
      var dist = fmtDist(m.distance);
      mk.bindPopup('<div class="pp"><h4>' + esc(m.name) + '</h4><p>' + esc(m.address) + '</p>' +
        (dist ? '<div class="d">' + dist + '</div>' : '') +
        '<button data-id="' + esc(m.id) + '">Yol Tarifi Al</button></div>');
      mk.on('click', function () { send({ type: 'select', id: m.id }); });
      markers[m.id] = mk;
    });
  };

  window.__setSelected = function (id) {
    for (var k in markers) { markers[k].setIcon(buildIcon(k === id)); }
  };

  window.__select = function (id) {
    var mk = markers[id];
    if (mk) { map.setView(mk.getLatLng(), 16, { animate: true }); mk.openPopup(); }
  };

  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button[data-id]') : null;
    if (b) { send({ type: 'directions', id: b.getAttribute('data-id') }); }
  });

  send({ type: 'ready' });
</script>
</body>
</html>`;
}

export default function MosqueFinder() {
  const theme = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);
  const {
    worshipState,
    loading: worshipLoading,
    refreshLocation,
  } = useWorship();
  const webViewRef = useRef<WebView>(null);
  const lastSearchCenterRef = useRef<Coordinate | null>(null);
  const selectedIdRef = useRef<string | null>(null);

  const [userCenter, setUserCenter] = useState<Coordinate | null>(null);
  const [selected, setSelected] = useState<Mosque | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [refreshingLocation, setRefreshingLocation] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [radius, setRadius] = useState(RADIUS_OPTIONS[0]);

  const mapHtml = useMemo(() => buildLeafletHtml(theme.success), [theme.success]);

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
      .filter((mosque) => mosque.distance <= radius)
      .sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
  }, [mosques, radius, userCenter]);

  const nearest = visibleMosques[0] ?? null;
  const nextRadius = RADIUS_OPTIONS.find((option) => option > radius);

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
      await fetchMosquesAround(center, radius);
    },
    [fetchMosquesAround, radius],
  );

  // Yarıçap değişince konum aynı kalsa da yeniden aranır.
  const changeRadius = useCallback((next: number) => {
    lastSearchCenterRef.current = null;
    setRadius(next);
  }, []);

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
    webViewRef.current?.injectJavaScript(
      `window.__select(${JSON.stringify(mosque.id)}); true;`,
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

  const onMapMessage = useCallback(
    (event: { nativeEvent: { data: string } }) => {
      try {
        const msg = JSON.parse(event.nativeEvent.data);
        if (msg.type === "ready") {
          setMapReady(true);
        } else if (msg.type === "select") {
          const found = visibleMosques.find((m) => m.id === msg.id);
          if (found) setSelected(found);
        } else if (msg.type === "directions") {
          const found = visibleMosques.find((m) => m.id === msg.id);
          if (found) openDirections(found);
        }
      } catch {
        // hatalı mesaj — yoksay
      }
    },
    [visibleMosques, openDirections],
  );

  // Liste/konum değiştiğinde haritadaki marker'ları yeniden çiz.
  useEffect(() => {
    if (!mapReady || !userCenter || !webViewRef.current) return;
    const payload = {
      user: { lat: userCenter.latitude, lng: userCenter.longitude },
      mosques: visibleMosques.map((m) => ({
        id: m.id,
        name: m.name,
        address: m.address,
        lat: m.latitude,
        lng: m.longitude,
        distance: m.distance ?? null,
      })),
      selectedId: selectedIdRef.current,
      radius,
    };
    webViewRef.current.injectJavaScript(
      `window.__setData(${JSON.stringify(payload)}); true;`,
    );
  }, [mapReady, radius, userCenter, visibleMosques]);

  // Yalnızca seçim değiştiğinde vurguyu güncelle (marker'ları silmeden).
  useEffect(() => {
    selectedIdRef.current = selected?.id ?? null;
    if (!mapReady || !webViewRef.current) return;
    webViewRef.current.injectJavaScript(
      `window.__setSelected(${JSON.stringify(selected?.id ?? null)}); true;`,
    );
  }, [mapReady, selected]);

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
              : `Konumunun ${radiusLabel(radius)} çevresi`}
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

      <View style={styles.radiusRow}>
        {RADIUS_OPTIONS.map((option) => {
          const active = option === radius;
          return (
            <TouchableOpacity
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${radiusLabel(option)} çevrede ara`}
              onPress={() => changeRadius(option)}
              disabled={active}
              hitSlop={{ top: 6, bottom: 6 }}
              style={[styles.radiusChip, active && styles.radiusChipActive]}
            >
              <Text
                allowFontScaling={false}
                style={[styles.radiusText, active && styles.radiusTextActive]}
              >
                {radiusLabel(option)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.mapWrapper}>
        <WebView
          ref={webViewRef}
          source={{ html: mapHtml }}
          style={styles.map}
          originWhitelist={["*"]}
          applicationNameForUserAgent="IslamicGuide"
          javaScriptEnabled
          domStorageEnabled
          onMessage={onMapMessage}
          onLoadStart={() => setMapReady(false)}
          androidLayerType="hardware"
          setSupportMultipleWindows={false}
          startInLoadingState
          renderLoading={() => (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={theme.success} />
            </View>
          )}
        />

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
            {fetchError ?? `${radiusLabel(radius)} içinde cami bulunamadı.`}
          </Text>
          {!fetchError && nextRadius ? (
            <TouchableOpacity
              style={styles.retryBtn}
              onPress={() => changeRadius(nextRadius)}
            >
              <Text allowFontScaling={false} style={styles.retryBtnText}>
                {radiusLabel(nextRadius)} Çevrede Ara
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.retryBtn} onPress={retryFetch}>
              <Text allowFontScaling={false} style={styles.retryBtnText}>
                Tekrar Dene
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {!loading && visibleMosques.length > 0 && (
        <View style={styles.bottomSheet}>
          <View style={styles.handleBar} />

          <Text allowFontScaling={false} style={styles.bottomSheetTitle}>
            {visibleMosques.length} CAMİ BULUNDU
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
    radiusRow: {
      flexDirection: "row",
      gap: 8,
      paddingHorizontal: 16,
      paddingBottom: 10,
    },
    radiusChip: {
      flex: 1,
      minHeight: 34,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.ui.level4,
      backgroundColor: theme.ui.level2,
    },
    radiusChipActive: {
      backgroundColor: theme.success,
      borderColor: theme.success,
    },
    radiusText: { fontSize: 12, fontWeight: "700", color: theme.text.level3 },
    radiusTextActive: { color: theme.ui.level1 },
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
