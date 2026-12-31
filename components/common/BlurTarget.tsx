// components/common/BlurTarget.tsx
//
// Android 12+ (expo-blur 55–57) için BlurTargetView sarmalayıcısı (seelogd mimarisi).
// Sekme çubuğu kendi hedeflediği yüzeyin İÇİNDE olamaz, KARDEŞİ olmalıdır.

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { Platform, View, ViewProps } from "react-native";
import { BlurTargetView } from "expo-blur";
import { androidSupportsNativeBlur } from "@/utils/blurSupport";

const HEDEF_ANLAMLI =
  Platform.OS === "android" && androidSupportsNativeBlur(Platform.Version);

export const BLUR_SCOPES = Object.freeze({
  root: "root",
  screen: "screen",
} as const);

export type BlurScopeName = (typeof BLUR_SCOPES)[keyof typeof BLUR_SCOPES];

interface BlurTargetContextValue {
  nodes: Record<string, any>;
  register: (name: string, node: any) => void;
}

const BlurTargetContext = createContext<BlurTargetContextValue | null>(null);

export function BlurTargetProvider({ children }: { children: React.ReactNode }) {
  const [nodes, setNodes] = useState<Record<string, any>>({});

  const register = useCallback((name: string, node: any) => {
    setNodes((current) => {
      if (current[name] === (node || null)) return current;
      return { ...current, [name]: node || null };
    });
  }, []);

  const value = useMemo(() => ({ nodes, register }), [nodes, register]);
  return (
    <BlurTargetContext.Provider value={value}>
      {children}
    </BlurTargetContext.Provider>
  );
}

interface BlurTargetSurfaceProps extends ViewProps {
  name: BlurScopeName;
  children?: React.ReactNode;
}

export function BlurTargetSurface({
  name,
  children,
  style,
  ...rest
}: BlurTargetSurfaceProps) {
  const ctx = useContext(BlurTargetContext);
  const register = ctx?.register;

  const attach = useCallback(
    (node: any) => {
      if (register) register(name, node || null);
    },
    [register, name],
  );

  if (!HEDEF_ANLAMLI || !register) {
    return (
      <View style={style} {...rest}>
        {children}
      </View>
    );
  }

  return (
    <BlurTargetView ref={attach as any} style={style} {...rest}>
      {children}
    </BlurTargetView>
  );
}

export function useBlurTargetRef(name: BlurScopeName): { current: any } | undefined {
  const node = useContext(BlurTargetContext)?.nodes?.[name] || null;
  return useMemo(() => (node ? { current: node } : undefined), [node]);
}
