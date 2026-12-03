import { component } from "../../catalog";

/** Retain every host place when the area plan exceeds the drawer's group budget. */
export function drawerGroups<T extends { group?: string }>(places: readonly T[]) {
  const labels = [...new Set(places.map((place) => place.group ?? ""))];
  if (labels.filter(Boolean).length > component.Drawer.maxGroups) return [{ label: "", places }];
  return labels.map((label) => ({ label, places: places.filter((place) => (place.group ?? "") === label) }));
}
