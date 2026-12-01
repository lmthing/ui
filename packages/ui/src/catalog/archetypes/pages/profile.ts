import { createMeta, composeProbes } from "../recipe";
import type { ArchetypeMeta } from "../recipe";
export const meta = createMeta(
  "profile",
  "Me or the person this screen is about",
  {
    me: "Profile Stats List Button?",
    person: "Profile Stats SectionTitle List",
  },
  {
    me: [
      "Identify the current subject from the supplied records; never invent an owner, name or status. If only collection records are supplied, name the collection in the screen title (e.g. My plants) and feature one record in Profile.",
      "Put one useful collection action in the optional Button after the List, only if it has a specific destination. For plant care use label Add plant with goto add_plant. Keep exactly one List for the other records, not a second List or an extra row for the action. Its row links go to individual records, not another copy of the collection.",
      "Use Stats for two independently grounded quantities. With plant records and rooms, show Plants and the count of distinct Rooms, not a guessed care status. Carry the supplied room and care interval into both the featured Profile and the other List rows (e.g. Bathroom · Water every seven days, within 36 characters for a List row). Link each List row to its own details, never duplicate the featured row, and keep unrequested axes null.",
    ],
    person: [
      'Make this a detail screen about one supplied record, never an overview of the collection. For the supplied plants, choose Fern: screen title "Fern profile", Profile.name "Fern" and Profile.meta "Bathroom".',
      "Include the required Stats component, but never invent tiles. Extract a measurement explicitly stated for the subject whenever possible: for Fern's 'Water every seven days', use label 'Watering interval', value '7', unit 'days'. Use an empty tiles array only when no measurement is available.",
      'Name the secondary section "Related plants" in SectionTitle.text, with no action. The List below it excludes Fern. Give each related record its location in meta, care interval in fact and its own details link in goto. Leave overflow, detail and mark null.',
    ],
  },
) satisfies ArchetypeMeta;
export const defaults = meta.defaults;
export const probes = composeProbes(meta);
