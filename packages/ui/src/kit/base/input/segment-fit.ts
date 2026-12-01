import { component, size, space } from "../../../catalog";

// Conservative advances in ems, not measured text. Flex layout still uses the actual font
// metrics when wrapping, and an unusually wide label can always wrap inside its own chip.
function advance(char: string) {
  if (/^[\p{Mark}\u200d]$/u.test(char)) return 0;
  if (/^[\s'.,:;!ijltI]$/u.test(char)) return 0.45;
  if (/^[mwMW@%&]$/u.test(char)) return 1;
  if (/^[A-Z0-9]$/u.test(char)) return 0.8;
  return /^[\x20-\x7e]$/.test(char) ? 0.65 : 1.2;
}

function textAdvance(text: string) {
  return Array.from(text).reduce((sum, char) => sum + advance(char), 0);
}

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
