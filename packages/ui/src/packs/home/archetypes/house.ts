import type { ArchetypeMeta, ComposeProbe } from "../../../catalog";

export const house = {
  id: "house",
  job: "The house's devices and scenes",
  defaultLayout: "rooms",
  layouts: {
    rooms: {
      writeHints: [
        'Use one Devices component with group:"sections" for all rooms, followed by a visible Note saying the controls are a mock until a smart-home service is connected. Do not split rooms or scenes into separate panels.',
        "With an empty cast use the valid neutral device fallback. Do not fake an empty sensor with on/level/temp; sensors are read-only with reading and unit, never switch settings. Show empty state in host state, not invalid device props.",
      ],
      recipe: [
        { allow: ["Devices"], required: true },
        { allow: ["Note"], required: true },
      ],
      defaults: [
        { id: "d1", c: "Devices", group: "sections" },
        { id: "n1", c: "Note" },
      ],
    },
    home_control: {
      writeHints: [
        "Use focused style with focus naming an existing device key, or omit focus to use the first device. No standalone slider preference replaces the connected device. Every scene target follows its referenced device's capabilities: blind targets have on:null and temp:null, only level; heat targets have level:null; sensors cannot be targets.",
      ],
      recipe: [
        { allow: ["Devices"], required: true, variant: "focused" },
        { allow: ["Note"], required: true },
      ],
      defaults: [
        { id: "d1", c: "Devices", style: "focused" },
        { id: "n1", c: "Note" },
      ],
    },
    home_scenes: {
      writeHints: [
        "Keep saved scenes on Devices above the rooms; leave style unset. With an empty cast an empty scenes seed is valid; do not invent device references or claim commands succeeded.",
      ],
      recipe: [
        { allow: ["Devices"], required: true },
        { allow: ["Note"], required: true },
      ],
      defaults: [
        { id: "d1", c: "Devices", group: "sections" },
        { id: "n1", c: "Note" },
      ],
    },
    cameras: {
      recipe: [
        { allow: ["CameraFeed"], required: true },
        { allow: ["Note"], required: true },
      ],
      defaults: [
        { id: "c1", c: "CameraFeed" },
        { id: "n1", c: "Note" },
      ],
    },
    routines: {
      recipe: [
        { allow: ["Routines"], required: true },
        { allow: ["Note"], required: true },
      ],
      defaults: [
        { id: "r1", c: "Routines" },
        { id: "n1", c: "Note" },
      ],
    },
  },
} as const satisfies ArchetypeMeta;
export const probes = [
  {
    kind: "compose",
    archetype: "house",
    layout: "rooms",
    brief: "Room-grouped connected devices and a clearly labelled service mock",
  },
  {
    kind: "compose",
    archetype: "house",
    layout: "home_control",
    brief: "A focused thermostat with measured temperature beside its set point",
  },
  {
    kind: "compose",
    archetype: "house",
    layout: "home_scenes",
    brief: "Saved household scenes above the room devices, with lock scenes confirmed",
  },
  {
    kind: "compose",
    archetype: "house",
    layout: "cameras",
    brief: "A connected greenhouse camera with arming controls and recent events, marked as a preview",
  },
  {
    kind: "compose",
    archetype: "house",
    layout: "routines",
    brief: "A schedule for grow lights and a humidity-triggered fan, with enable switches and manual runs",
  },
] satisfies ComposeProbe[];
