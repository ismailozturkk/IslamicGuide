// /hooks/useCompass.ts
import { Magnetometer } from "expo-sensors";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing } from "react-native";

export function useCompass(qiblaAngle: number = 0) {
  const [subscription, setSubscription] = useState<any>(null);
  const [isAligned, setIsAligned] = useState(false);
  const [normalizedHeading, setNormalizedHeading] = useState(0);

  const compassAnim = useRef(new Animated.Value(0)).current;
  const smoothedAngle = useRef(0);
  const qiblaRef = useRef(qiblaAngle);

  useEffect(() => {
    qiblaRef.current = qiblaAngle;
  }, [qiblaAngle]);

  useEffect(() => {
    Magnetometer.setUpdateInterval(60);
    setSubscription(Magnetometer.addListener(onData));

    return () => {
      subscription?.remove();
    };
  }, []);

  const onData = (data: any) => {
    const { x, y } = data;

    let angle = Math.atan2(y, x) * (180 / Math.PI);
    angle -= 90;
    if (angle < 0) angle += 360;

    // Smoothing
    const alpha = 0.15;
    let diff = angle - smoothedAngle.current;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;

    smoothedAngle.current += alpha * diff;

    let heading = smoothedAngle.current;
    if (heading < 0) heading += 360;
    if (heading >= 360) heading -= 360;

    setNormalizedHeading(heading);

    // Hizalama
    let delta = Math.abs(heading - qiblaRef.current);
    if (delta > 180) delta = 360 - delta;

    setIsAligned(delta < 5);

    Animated.timing(compassAnim, {
      toValue: -heading,
      duration: 100,
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();
  };

  return {
    compassAnim,
    isAligned,
    normalizedHeading,
  };
}
