import { z } from "zod";
import { screenId, text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

const status = z.enum(["ready", "downloading", "missing", "uploading", "failed"]);

/**
 * `FileList`'s point (trial parts T6b): `row` draws one file as the component words it (its format, size, pages
 * and status line), never its file reference. Its events are the file's own: `open` (the row's press) and
 * `download`, offered when the file is ready, and `remove`, offered when the list lets files be removed.
 */
export const fileListPoints = {
  component: "FileList",
  points: {
    row: {
      scope: "FileList",
      props: z.strictObject({
        item,
        name: text(48),
        format: text(16),
        size: text(16),
        pages: text(16).optional(),
        status,
        statusText: text(24),
        removable: z.boolean().optional(),
        goto: screenId.optional(),
      }),
      events: {
        open: { part: "root", action: "press", item: true, when: { prop: "status", equals: "ready" } },
        download: {
          part: "download",
          action: "press",
          item: true,
          when: { prop: "status", equals: "ready" },
        },
        remove: { part: "remove", action: "press", item: true, when: { prop: "removable" } },
      },
      samples: [
        {
          item: "r1",
          name: "Lease.pdf",
          format: "PDF",
          size: "240 KB",
          pages: "4 pages",
          status: "ready",
          statusText: "Ready",
        },
        {
          item: "r2",
          name: "Photos.zip",
          format: "ZIP",
          size: "12 MB",
          status: "uploading",
          statusText: "Uploading",
          removable: true,
        },
      ],
      host: (sample) =>
        itemsHost(
          "files",
          sample,
          {
            fileRef: `file-${String(sample.item)}`,
            name: sample.name,
            ext: "pdf",
            sizeBytes: 2048,
            status: sample.status,
            ...pointFields(sample, ["goto"]),
          },
          (at) => ({
            fileRef: `file-${at + 1}`,
            name: `Note ${at + 1}.pdf`,
            ext: "pdf",
            sizeBytes: 1024,
            status: "missing",
          }),
          { removable: sample.removable === true },
        ),
    },
  },
} as const satisfies PointTable;
