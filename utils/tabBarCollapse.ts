// utils/tabBarCollapse.ts
//
// Scroll-driven tab bar grow/shrink (seelogd mimarisi).

export const TAB_BAR_COLLAPSE_SCALE_DELTA = 0.2;
export const TAB_BAR_MIN_SCALE = 1 - TAB_BAR_COLLAPSE_SCALE_DELTA;
export const TAB_BAR_NATIVE_SCALE_ENABLED = true;
export const TAB_BAR_NATIVE_STEP = 0.01;
export const TAB_BAR_COLLAPSE_DISTANCE = 70;
export const TAB_BAR_COLLAPSE_FLOOR = 24;
export const TAB_BAR_SCROLL_UNSET = -1;

export function shouldForwardCollapse(last: number, next: number): boolean {
  "worklet";
  if (last < 0) return true;
  if (next === last) return false;
  if (next === 0 || next === 1) return true;
  return Math.abs(next - last) >= TAB_BAR_NATIVE_STEP;
}

export function advanceTabBarCollapse(
  collapseProgress: { value: number },
  lastScrollY: { value: number },
  offsetY: number,
): void {
  "worklet";
  if (typeof offsetY !== "number" || Number.isNaN(offsetY)) return;
  const y = offsetY > 0 ? offsetY : 0;

  if (lastScrollY.value < 0) {
    lastScrollY.value = y;
    if (y <= TAB_BAR_COLLAPSE_FLOOR) collapseProgress.value = 0;
    return;
  }

  const delta = y - lastScrollY.value;
  lastScrollY.value = y;

  if (y <= TAB_BAR_COLLAPSE_FLOOR) {
    collapseProgress.value = 0;
    return;
  }

  const next = collapseProgress.value + delta / TAB_BAR_COLLAPSE_DISTANCE;
  collapseProgress.value = next < 0 ? 0 : next > 1 ? 1 : next;
}
