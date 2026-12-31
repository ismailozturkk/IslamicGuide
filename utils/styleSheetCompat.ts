// utils/styleSheetCompat.ts
//
// React Native 0.85+, `StyleSheet.absoluteFillObject`'i kaldırdı (0.86.3'te
// yalnızca `StyleSheet.absoluteFill` dışa aktarılıyor). Üçüncü parti paketler
// (ör. react-native-calendars) render sırasında `StyleSheet.absoluteFillObject`
// okuduğunda `undefined` görmemesi için açılışta `absoluteFill`'e eşitlenir.

export function applyStyleSheetCompat(styleSheet: any): boolean {
  if (!styleSheet || typeof styleSheet !== "object") return false;
  if (styleSheet.absoluteFillObject != null) return false;
  const fill = styleSheet.absoluteFill;
  if (fill == null) return false;
  try {
    styleSheet.absoluteFillObject = fill;
  } catch {
    return false;
  }
  return styleSheet.absoluteFillObject === fill;
}

export default applyStyleSheetCompat;
