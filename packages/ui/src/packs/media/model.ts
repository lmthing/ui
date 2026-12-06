import type { PackModel } from "../../catalog";

/** Media's data model: saved podcast series, episodes, chapter markers and highlights. */
export const model = {
  pack: "media",
  roles: {
    listener: { name: "Listener", purpose: "Browses saved shows, opens episodes and revisits highlights." },
  },
  types: {
    show: {
      name: "Saved show",
      plural: "Saved shows",
      title: "title",
      count: 4,
      fields: {
        title: {
          kind: "text",
          label: "Show",
          required: true,
          max: 32,
          names: "thing",
          sample: { pool: ["The Fern Shelf", "Window Pots", "The Slow Walk", "Out with Clover"] },
        },
        author: {
          kind: "text",
          label: "Presenter",
          required: true,
          max: 24,
          names: "person",
          sample: { pool: ["Noor Martin", "Maya Chen", "Ella Price", "Sam Reed"], with: "title" },
        },
        cover: {
          kind: "photo",
          label: "Cover",
          required: true,
          sample: {
            pool: ["lib:fern_shelf", "lib:window_pots", "lib:slow_walk", "lib:clover_walk"],
            with: "title",
          },
        },
        progress: {
          kind: "number",
          label: "Heard fraction",
          required: true,
          min: 0,
          max: 1,
          sample: { min: 0, max: 0.72, values: [0.407, 0, 0.72, 0.19], with: "title" },
        },
      },
    },
    episode: {
      name: "Episode",
      plural: "Episodes",
      title: "title",
      count: 9,
      fields: {
        show: {
          kind: "ref",
          label: "Show",
          required: true,
          entity: "show",
          sample: { counts: [3, 2, 2, 2] },
        },
        title: {
          kind: "text",
          label: "Episode",
          required: true,
          max: 32,
          names: "thing",
          sample: {
            pool: [
              "A window for your fern",
              "When the soil dries",
              "Dividing a crowded pot",
              "Basil on a sunny sill",
              "A tray for the seedlings",
              "The towpath at dawn",
              "A loop through the orchard",
              "Clover learns to wait",
              "A quieter park route",
            ],
          },
        },
        subtitle: {
          kind: "text",
          label: "Summary",
          required: true,
          max: 36,
          names: "words",
          sample: {
            pool: [
              "Finding bright, indirect light",
              "Checking before you water",
              "Making room for new growth",
              "Pinching back the growing tips",
              "Keeping the compost evenly moist",
              "Listening for the first reed birds",
              "A short route among the trees",
              "Practising at the garden gate",
              "Finding space away from traffic",
            ],
            with: "title",
          },
        },
        released: {
          kind: "date",
          label: "Released",
          required: true,
          sample: { days: [-22, -3], values: [-22, -15, -8, -12, -5, -19, -11, -10, -3], with: "title" },
        },
        seconds: {
          kind: "integer",
          label: "Duration",
          required: true,
          min: 1,
          max: 36000,
          unit: "s",
          sample: {
            min: 700,
            max: 1460,
            values: [1120, 1240, 1460, 700, 940, 1000, 1000, 1140, 1260],
            with: "title",
          },
        },
        played: {
          kind: "number",
          label: "Heard fraction",
          required: true,
          min: 0,
          max: 1,
          sample: { min: 0, max: 1, values: [1, 0.35, 0, 0, 0, 1, 0.44, 0.4, 0], with: "title" },
        },
        chapter_index: {
          kind: "enum",
          label: "Chapter index",
          required: true,
          values: [
            { value: "indexed", label: "Indexed" },
            { value: "none", label: "No chapters" },
          ],
          final: [],
          sample: { pool: ["indexed", "none", "none", "none", "none", "none", "none", "none", "none"] },
        },
        download: {
          kind: "enum",
          label: "Offline request",
          required: true,
          values: [
            { value: "none", label: "Not requested" },
            { value: "queued", label: "Queued" },
          ],
          final: [],
          sample: { pool: ["none"] },
        },
      },
    },
    chapter: {
      name: "Chapter",
      plural: "Chapters",
      title: "title",
      count: 4,
      fields: {
        episode: {
          kind: "ref",
          label: "Episode",
          required: true,
          entity: "episode",
          sample: { counts: [4] },
        },
        title: {
          kind: "text",
          label: "Chapter",
          required: true,
          max: 32,
          names: "thing",
          sample: {
            pool: [
              "Start at the window",
              "Watch the moving shadow",
              "Move the pot back",
              "Check the new fronds",
            ],
          },
        },
        at: {
          kind: "integer",
          label: "Offset",
          required: true,
          min: 0,
          max: 36000,
          unit: "s",
          sample: { min: 0, max: 866, values: [0, 163, 428, 866], with: "title" },
        },
      },
    },
    highlight: {
      name: "Saved highlight",
      plural: "Saved highlights",
      title: "quote",
      count: 2,
      fields: {
        episode: {
          kind: "ref",
          label: "Episode",
          required: true,
          entity: "episode",
          sample: { counts: [1, 1] },
        },
        quote: {
          kind: "text",
          label: "Quote",
          required: true,
          max: 240,
          names: "words",
          sample: {
            pool: [
              "If the shadow has a hard edge, move the pot a little farther from the glass.",
              "Check below the surface before reaching for the watering can.",
            ],
          },
        },
        note: {
          kind: "text",
          label: "Listener note",
          required: true,
          max: 120,
          names: "words",
          sample: {
            pool: [
              "Try this on the living room sill at noon.",
              "Check Sunday morning, not after every glance at the pot.",
            ],
            with: "quote",
          },
        },
        at_label: {
          kind: "text",
          label: "Playback position label",
          required: true,
          max: 12,
          names: "words",
          sample: { pool: ["7:28", "4:05"], with: "quote" },
        },
      },
    },
  },
  jobs: {
    download: {
      name: "Queue an offline download",
      role: "listener",
      op: "update",
      on: "episode",
      status: { field: "download", from: ["none"], to: "queued" },
    },
  },
  uses: [
    {
      component: "Library",
      roles: ["listener"],
      shows: "list",
      type: "show",
      props: {
        items: {
          rows: "show",
          cells: {
            title: "title",
            by: "author",
            photo: "cover",
            progress: "progress",
            goto: { goto: "show" },
          },
        },
      },
      actions: { "root.press": { open: true } },
    },
    {
      component: "Playlist",
      roles: ["listener"],
      shows: "one",
      type: "show",
      props: {
        style: { fixed: "episodes", why: "show the saved podcast episodes as a listening list" },
        items: {
          rows: "episode",
          via: "show",
          order: "released",
          cells: {
            title: "title",
            sub: "subtitle",
            seconds: "seconds",
            played: "played",
            goto: { goto: "episode" },
          },
        },
      },
      actions: { "root.press": { open: true }, "trail.press": { job: "download" } },
    },
    {
      component: "ChapterList",
      roles: ["listener"],
      shows: "one",
      type: "episode",
      where: { chapter_index: ["indexed"] },
      props: { chapters: { rows: "chapter", via: "episode", cells: { title: "title", at: "at" } } },
      actions: {
        "root.press": { local: "seeks the same-screen Player to the chapter without editing the recording" },
      },
    },
    {
      component: "Highlights",
      roles: ["listener"],
      shows: "list",
      type: "highlight",
      props: {
        items: {
          rows: "highlight",
          cells: {
            text: "quote",
            from: "episode.title",
            at: "at_label",
            note: "note",
            goto: { goto: "episode" },
          },
        },
      },
      actions: { "root.press": { open: true } },
    },
  ],
  leaves: {
    Collection:
      "The series summary (item count and total running time) and play-all queue read the host's playlist device data. Record-bound Collection props cannot supply this data.",
    MiniPlayer:
      "This code-owned transport draws the host's current recording, playhead and play/pause state across screens; static library records are not that state.",
    Transcript:
      "Caption rows can come from records, but Save uses the highlights.saveLine host command and the active line follows the current Player playhead.",
    AudioMatch:
      "The recognition state and history are projected from host audioRecognition data; starting and stopping use host commands for microphone capture and recognition.",
  },
} satisfies PackModel;
