import * as Location from "expo-location";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Button,
  StyleSheet,
  Text,
  View,
} from "react-native";

// AlAdhan API fetch fonksiyonu
async function fetchPrayerTimes(lat: number, lng: number, method = 13) {
  const url = `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lng}&method=${method}`;
  const resp = await fetch(url);
  const data = await resp.json();

  if (!data || !data.data || !data.data.timings)
    throw new Error("Namaz vakitleri alınamadı");
  return data.data.timings;
}

const PrayerTimes = () => {
  const [loading, setLoading] = useState(true);
  const [times, setTimes] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const loadTimes = async () => {
    try {
      setLoading(true);
      setError(null);

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") throw new Error("Konum izni verilmedi");

      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      const fetchedTimes = await fetchPrayerTimes(latitude, longitude);
      setTimes(fetchedTimes);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimes();
  }, []);

  if (loading) return <ActivityIndicator style={{ marginTop: 20 }} />;
  if (error)
    return (
      <View style={{ padding: 16 }}>
        <Text style={{ color: "red" }}>Hata: {error}</Text>
        <Button title="Tekrar dene" onPress={loadTimes} />
      </View>
    );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Namaz Vakitleri</Text>
      {times && (
        <>
          <Text style={styles.time}>Fajr: {times.Fajr}</Text>
          <Text style={styles.time}>Sunrise: {times.Sunrise}</Text>
          <Text style={styles.time}>Dhuhr: {times.Dhuhr}</Text>
          <Text style={styles.time}>Asr: {times.Asr}</Text>
          <Text style={styles.time}>Maghrib: {times.Maghrib}</Text>
          <Text style={styles.time}>Isha: {times.Isha}</Text>
        </>
      )}
    </View>
  );
};

export default PrayerTimes;

const styles = StyleSheet.create({
  container: { padding: 16 },
  title: { fontSize: 18, fontWeight: "bold", marginBottom: 12, color: "white" },
  time: { fontSize: 16, marginVertical: 2, color: "white" },
});
