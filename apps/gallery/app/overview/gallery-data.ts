import {
  components,
  packOf,
  presets,
  type ComponentName,
  type Meta,
  type StateName,
} from "@lmthing/ui/catalog";

export const modes = ["light", "dark"] as const;
export const groups = ["structure", "content", "data", "input", "action", "beyond", "escape"] as const;
export type GalleryGroup = { kind: "core" | "pack"; group: string };
export type Cell = {
  id: ComponentName;
  example: unknown;
  index: number;
  state: StateName;
  drawn?: true;
  scanner?: true;
  /** A date or time Field drawn with its picker open, at this step. */
  picker?: "date" | "time";
};
export const componentIds = (Object.keys(components) as ComponentName[]).sort();

export function screenPresets(ids: readonly string[]) {
  return ids.length ? presets.filter(({ id }) => ids.includes(id)) : presets;
}

// Keep existing frames in place, then append one drawn preview per playable example.
export function cellsOf(id: ComponentName): Cell[] {
  const { meta, examples }: { meta: Meta; examples: readonly unknown[] } = components[id];
  const states = meta.states ?? ["filled"];
  const filled = examples.map((example, index) => ({ id, example, index, state: "filled" as const }));
  return [
    ...filled,
    ...states
      .filter((state) => state !== "filled")
      .map((state) => ({ id, example: examples[0], index: 0, state })),
    ...(meta.draw && meta.status !== "draft"
      ? filled.map((cell) => ({ ...cell, drawn: true as const }))
      : []),
    ...(meta.actions?.scannerBrightness?.length
      ? filled
          .filter(({ example }) => (example as { bright?: boolean }).bright === true)
          .map((cell) => ({ ...cell, scanner: true as const }))
      : []),
  ];
}

const cellState = (cell: Cell) =>
  cell.picker ? `picker_${cell.picker}` : cell.scanner ? "scanner" : cell.drawn ? "drawn" : cell.state;
export const cellKey = (cell: Cell) => `${cell.index}_${cellState(cell)}`;
export const cellLabel = (cell: Cell) => `${cellState(cell)} ${cell.index + 1}`;

export function variantCount(id: ComponentName): number {
  return cellsOf(id).length * presets.length * modes.length;
}

export function groupAnchor({ kind, group }: GalleryGroup): string {
  return kind === "pack" && groups.some((core) => core === group) ? `pack-${group}` : group;
}

export function groupedIds(
  filter: string,
  query = new URLSearchParams(),
): (GalleryGroup & { ids: ComponentName[] })[] {
  const text = filter.trim().toLowerCase();
  const pack = query.get("pack");
  const core = query.get("group");
  const ownership = packOf as Record<string, string | undefined>;
  const packGroups = [...new Set(Object.values(ownership))].filter((id): id is string => !!id).sort();
  const sections: GalleryGroup[] = [
    ...groups.map((group) => ({ kind: "core" as const, group })),
    ...packGroups.map((group) => ({ kind: "pack" as const, group })),
  ];
  return sections
    .filter(({ kind, group }) =>
      pack ? kind === "pack" && group === pack : !core || (kind === "core" && group === core),
    )
    .map(({ kind, group }) => ({
      kind,
      group,
      ids: componentIds.filter((id) => {
        const { meta } = components[id];
        return (
          (kind === "pack" ? ownership[id] === group : !ownership[id] && meta.group === group) &&
          (id.toLowerCase().includes(text) || meta.purpose.toLowerCase().includes(text))
        );
      }),
    }))
    .filter(({ ids }) => ids.length > 0);
}

export const draftLabel = (id: string) => `${id} · draft`;
