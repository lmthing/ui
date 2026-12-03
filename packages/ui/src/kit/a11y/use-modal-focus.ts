import { useLayoutEffect, useRef } from "react";
import type { TamaguiElement } from "tamagui";
import { useKit } from "../provider";

function modalTargets(panel: HTMLElement | null) {
  return Array.from(panel?.querySelectorAll<HTMLElement>("button, input, [tabindex], a[href]") ?? []).filter(
    (target) =>
      target.tabIndex >= 0 &&
      !target.closest('[inert], [hidden], [disabled], [aria-hidden="true"], [aria-disabled="true"]'),
  );
}

export function useModalFocus(onDismiss: () => void, returnTo: string | undefined, enabled = true) {
  const { nativeHost, root } = useKit();
  const panel = useRef<TamaguiElement>(null);
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;
  useLayoutEffect(() => {
    if (!enabled) return;
    const restore = nativeHost?.focusModal?.(panel.current);
    const unsubscribeBack = nativeHost?.listenBack?.(() => dismiss.current());
    if (typeof document === "undefined")
      return () => {
        unsubscribeBack?.();
        if (typeof restore === "function") restore();
      };
    const node = panel.current as HTMLElement | null;
    const sourceRoot = node?.closest("[data-kit-screen]") ?? (root.current as HTMLElement | null);
    const addressed =
      returnTo && sourceRoot?.querySelector<HTMLElement>(`[data-testid="${CSS.escape(returnTo)}"]`);
    const before = addressed || (document.activeElement as HTMLElement | null);
    (modalTargets(node)[0] ?? node)?.focus({ preventScroll: true });
    const keydown = (event: KeyboardEvent) => {
      if (!node?.contains(document.activeElement)) return;
      if (event.key === "Escape") {
        event.preventDefault();
        dismiss.current();
      }
      if (event.key === "Tab") {
        const targets = modalTargets(node);
        const first = targets[0];
        const last = targets.at(-1);
        if (!first) {
          event.preventDefault();
        } else if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", keydown);
    return () => {
      document.removeEventListener("keydown", keydown);
      queueMicrotask(() => {
        const target =
          (returnTo && sourceRoot?.querySelector<HTMLElement>(`[data-testid="${CSS.escape(returnTo)}"]`)) ||
          before;
        if (
          (document.activeElement === document.body || node?.contains(document.activeElement)) &&
          target?.isConnected
        )
          target.focus({ preventScroll: true });
      });
      unsubscribeBack?.();
      if (typeof restore === "function") restore();
    };
  }, [returnTo, nativeHost, enabled, root]);
  return panel;
}
