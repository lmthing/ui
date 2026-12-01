import { component, size, space } from "../../../catalog";
import { textAdvance } from "../text";

export function segmentColumns(
  width: number | undefined,
  fontSize: number,
  labels: readonly { label: string; custom: boolean }[],
) {
  if (width === undefined || labels.length <= 1) return 1;
  const available = width - space.xs * 2;
  let singleRow = labels.length;
  let reflow = labels.length - 1;
  for (const { label, custom } of labels) {
    const padding = space.sm * 2 + (custom ? space.xs * 2 : 0);
    const fits = (ems: number) => {
      const slot = Math.max(
        size.control.md,
        Math.ceil(ems * fontSize) + padding + 2 * component.base.strongBorder,
      );
      return Math.floor(available / slot);
    };
    singleRow = Math.min(singleRow, fits(textAdvance(label)));
    // Use ordinary whitespace as wrap points, keeping nonbreaking spaces inside words.
    reflow = Math.min(reflow, fits(Math.max(...label.split(/[ \t\r\n\f]+/u).map(textAdvance))));
  }
  if (singleRow === labels.length) return singleRow;
  const rows = Math.ceil(labels.length / Math.max(1, reflow));
  return Math.ceil(labels.length / rows);
}
