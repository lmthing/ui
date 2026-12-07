/**
 * How far (in the scroller's own pixels) a scroller moves so a picker that opened under its field shows whole, as
 * scrollIntoView's nearest alignment would: a calendar must not open below the fold or behind a pinned button.
 * Rectangles are on screen; `scale` is the scroller's drawn height over its own (the stage draws the phone scaled).
 */
export function pickerRevealDelta(
  picker: { top: number; bottom: number },
  viewport: { top: number; bottom: number },
  scale = 1,
) {
  const extent = viewport.bottom - viewport.top;
  const start = picker.top - viewport.top;
  const end = picker.bottom - viewport.top;
  const delta =
    extent <= 0 || (start >= 0 && end <= extent) ? 0 : end - start > extent || start < 0 ? start : end - extent;
  return scale > 0 ? delta / scale : delta;
}

/** Scroll the nearest scrolling ancestor of an opened picker (web) so the picker shows whole. */
export function revealPicker(element: HTMLElement) {
  for (let node = element.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if (!/(auto|scroll)/.test(overflowY) || node.scrollHeight <= node.clientHeight) continue;
    const viewport = node.getBoundingClientRect();
    const scale = node.clientHeight ? viewport.height / node.clientHeight : 1;
    const delta = pickerRevealDelta(element.getBoundingClientRect(), viewport, scale);
    if (delta) node.scrollBy({ top: delta });
    return;
  }
}
