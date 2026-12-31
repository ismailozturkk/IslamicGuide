import { toDateKey } from "@/utils/dateKey";
import IconSymbol from "@/components/IconSymbol";
import { DailyWeather, WeatherData } from "@/services/weatherService";
import { LinearGradient } from "expo-linear-gradient";
import React, { memo } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type WeatherError = "network" | "missing_location" | null;

type Props = {
  weather: WeatherData | null;
  loading: boolean;
  error: WeatherError;
  location?: string | null;
  forecast?: DailyWeather[];
  onRefresh?: () => void;
};

function StatChip({
  icon,
  value,
  label,
}: {
  icon: string;
  value: string;
  label: string;
}) {
  return (
    <View style={styles.statChip}>
      <IconSymbol
        family="Ionicons"
        name={icon}
        size={12}
        color="rgba(255,255,255,0.58)"
      />
      <View>
        <Text allowFontScaling={false} style={styles.statValue}>
          {value}
        </Text>
        <Text allowFontScaling={false} style={styles.statLabel}>
          {label}
        </Text>
      </View>
    </View>
  );
}

export const CurrentWeatherCard = memo(function CurrentWeatherCard({
  weather,
  loading,
  error,
  location,
  forecast = [],
  onRefresh,
}: Props) {
  if (loading) {
    return (
      <View style={[styles.card, styles.stateCard]}>
        <ActivityIndicator color="#41FFC0" size="small" />
        <Text allowFontScaling={false} style={styles.stateText}>
          Hava durumu yükleniyor...
        </Text>
      </View>
    );
  }

  if (error || !weather) {
    return (
      <View style={[styles.card, styles.stateCard]}>
        <Text allowFontScaling={false} style={styles.stateEmoji}>
          {error === "missing_location" ? "📍" : "🌐"}
        </Text>
        <Text allowFontScaling={false} style={styles.stateTitle}>
          {error === "missing_location"
            ? "Konum bekleniyor"
            : "Hava durumu alınamadı"}
        </Text>
        {onRefresh && (
          <TouchableOpacity onPress={onRefresh} style={styles.retryButton}>
            <Text allowFontScaling={false} style={styles.retryText}>
              Tekrar dene
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  const gradStart = weather.conditionColor; // Saydamlık kapatıldı
  const gradEnd = weather.isDay ? "#132238" : "#0B1020";

  return (
    <LinearGradient
      colors={[gradStart, gradEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}
    >
      <View
        pointerEvents="none"
        style={[
          styles.glow,
          { backgroundColor: `${weather.conditionColor}24` },
        ]}
      />

      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          {!!location && (
            <View style={styles.locationRow}>
              <IconSymbol
                family="Ionicons"
                name="location"
                size={10}
                color="rgba(255,255,255,0.62)"
              />
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                style={styles.locationText}
              >
                {location}
              </Text>
            </View>
          )}
          <Text allowFontScaling={false} style={styles.conditionText}>
            {weather.conditionLabel}
          </Text>
        </View>

        {onRefresh && (
          <TouchableOpacity
            onPress={onRefresh}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.refreshButton}
          >
            <IconSymbol
              family="Ionicons"
              name="refresh"
              size={15}
              color="rgba(255,255,255,0.62)"
            />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.tempRow}>
        <Text allowFontScaling={false} style={styles.weatherEmoji}>
          {weather.conditionEmoji}
        </Text>
        <View>
          <Text allowFontScaling={false} style={styles.tempText}>
            {weather.tempC}°
          </Text>
          <Text allowFontScaling={false} style={styles.feelsText}>
            Hissedilen {weather.feelsLikeC}°
          </Text>
        </View>
        <View style={styles.minMaxCol}>
          <Text allowFontScaling={false} style={styles.maxText}>
            ↑ {weather.maxC}°
          </Text>
          <Text allowFontScaling={false} style={styles.minText}>
            ↓ {weather.minC}°
          </Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        <StatChip icon="water-outline" value={`${weather.humidity}%`} label="Nem" />
        <StatChip
          icon="speedometer-outline"
          value={`${weather.windKph} km/s`}
          label="Rüzgar"
        />
        <StatChip
          icon={weather.isDay ? "sunny-outline" : "moon-outline"}
          value={weather.isDay ? "Gündüz" : "Gece"}
          label="Zaman"
        />
      </View>

      {forecast.length > 0 && (
        <View style={styles.forecastRow}>
          {forecast.slice(0, 5).map((item) => {
            const isToday = item.date === toDateKey();
            return (
              <View
                key={item.date}
                style={[
                  styles.forecastChip,
                  isToday && {
                    backgroundColor: "rgba(65,255,192,0.14)",
                    borderColor: "rgba(65,255,192,0.35)",
                  },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.forecastDay,
                    isToday && { color: "#41FFC0" },
                  ]}
                >
                  {isToday ? "Bugün" : item.dayLabel}
                </Text>
                <Text allowFontScaling={false} style={styles.forecastEmoji}>
                  {item.conditionEmoji}
                </Text>
                <Text allowFontScaling={false} style={styles.forecastTemp}>
                  {item.maxC}°
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </LinearGradient>
  );
});

const styles = StyleSheet.create({
  card: {
    height: 264,
    marginHorizontal: 15,
    marginBottom: 8,
    borderRadius: 22,
    padding: 15,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 4,
  },
  stateCard: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "rgba(30,41,59,0.92)",
  },
  stateText: {
    color: "rgba(255,255,255,0.62)",
    fontSize: 12,
    fontWeight: "600",
  },
  stateEmoji: {
    fontSize: 24,
  },
  stateTitle: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 13,
    fontWeight: "700",
  },
  retryButton: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: "rgba(65,255,192,0.14)",
    marginTop: 2,
  },
  retryText: {
    color: "#41FFC0",
    fontSize: 11,
    fontWeight: "800",
  },
  glow: {
    position: "absolute",
    width: 190,
    height: 190,
    borderRadius: 95,
    top: -66,
    right: -54,
  },
  topRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 2,
  },
  locationText: {
    color: "rgba(255,255,255,0.62)",
    fontSize: 11,
    fontWeight: "700",
    maxWidth: 220,
  },
  conditionText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  refreshButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  tempRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 10,
  },
  weatherEmoji: {
    fontSize: 42,
  },
  tempText: {
    color: "#FFFFFF",
    fontSize: 46,
    lineHeight: 50,
    fontWeight: "900",
  },
  feelsText: {
    color: "rgba(255,255,255,0.58)",
    fontSize: 12,
    fontWeight: "600",
  },
  minMaxCol: {
    marginLeft: "auto",
    alignItems: "flex-end",
    gap: 4,
  },
  maxText: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 14,
    fontWeight: "800",
  },
  minText: {
    color: "rgba(255,255,255,0.52)",
    fontSize: 14,
    fontWeight: "800",
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
    width: "100%",
  },
  forecastRow: {
    flexDirection: "row",
    gap: 6,
    width: "100%",
    marginTop: 8,
  },
  forecastChip: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    backgroundColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 5,
  },
  forecastDay: {
    color: "rgba(255,255,255,0.58)",
    fontSize: 9,
    fontWeight: "800",
  },
  forecastEmoji: {
    fontSize: 16,
    marginTop: 1,
  },
  forecastTemp: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
    marginTop: 1,
  },
  statChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  statValue: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  statLabel: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 9,
    fontWeight: "700",
  },
});
