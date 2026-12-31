// components/navigation/TabScrollMarker.tsx
import React, { forwardRef } from "react";
import { Platform, StyleSheet } from "react-native";
import { tabBarNativeSupport } from "@/services/tabBarCapabilities";

const EDGE_EFFECTS = Object.freeze({ top: "hidden" as const });

function loadMarker(): React.ComponentType<any> | null {
  if (Platform.OS !== "ios" || !tabBarNativeSupport.nativeTabsAvailable) {
    return null;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("react-native-screens/experimental").ScrollViewMarker ?? null;
  } catch {
    return null;
  }
}

const ScrollViewMarker = loadMarker();

export default function TabScrollMarker({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!ScrollViewMarker) return <>{children}</>;
  return (
    <ScrollViewMarker style={styles.fill} scrollEdgeEffects={EDGE_EFFECTS}>
      {children}
    </ScrollViewMarker>
  );
}

export function markTabScroll<P extends object>(
  Scrollable: React.ComponentType<P>,
) {
  const Marked = forwardRef<any, P>(function MarkedTabScroll(props, ref) {
    return (
      <TabScrollMarker>
        <Scrollable {...(props as P)} ref={ref} />
      </TabScrollMarker>
    );
  });
  Marked.displayName = `Marked(${Scrollable.displayName || Scrollable.name || "Scroll"})`;
  return Marked;
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
