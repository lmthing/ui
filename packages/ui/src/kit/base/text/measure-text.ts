import { isWeb } from "tamagui";

// Conservative advances in ems when the platform does not expose glyph measurements.
function advance(char: string) {
  if (/^[\p{Mark}\u200d]$/u.test(char)) return 0;
  if (/^[\s'.,:;!ijltI]$/u.test(char)) return 0.45;
  if (/^[mwMW@%&]$/u.test(char)) return 1;
  if (/^[A-Z0-9]$/u.test(char)) return 0.8;
  return /^[\x20-\x7e]$/.test(char) ? 0.65 : 1.2;
}

export function textAdvance(text: string) {
  return Array.from(text).reduce((sum, char) => sum + advance(char), 0);
}

export function textMeasurer(font: string, { weight, size }: { weight: string; size: number }) {
  const ctx =
    isWeb && typeof document !== "undefined" ? document.createElement("canvas").getContext("2d") : null;
  if (!ctx) return (text: string) => textAdvance(text) * size;
  ctx.font = `${weight} ${size}px ${font}`;
  return (text: string) => ctx.measureText(text).width;
}

/** The smallest width that can hold every word on up to two lines. */
export function minTwoLineWidth(text: string, measure: (line: string) => number) {
  const words = text.trim().split(/[ \t\r\n\f]+/u);
  let width = measure(text);
  for (let i = 1; i < words.length; i++) {
    width = Math.min(
      width,
      Math.max(measure(words.slice(0, i).join(" ")), measure(words.slice(i).join(" "))),
    );
  }
  return width;
}
