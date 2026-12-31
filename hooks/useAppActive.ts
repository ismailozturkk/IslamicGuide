// hooks/useAppActive.ts
import { useEffect, useState } from "react";
import { AppState, AppStateStatus } from "react-native";

export default function useAppActive(): boolean {
  const [active, setActive] = useState(
    () => (AppState.currentState || "active") === "active",
  );

  useEffect(() => {
    const sub = AppState.addEventListener("change", (next: AppStateStatus) => {
      setActive(next === "active");
    });
    return () => sub.remove();
  }, []);

  return active;
}
