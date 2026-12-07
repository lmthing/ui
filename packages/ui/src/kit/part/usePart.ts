import {
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type Ref,
  type RefObject,
} from "react";
import { isWeb, type TamaguiElement } from "tamagui";
import { formatAddress } from "../../catalog";
import { useKit } from "../provider";
import { usePartContext } from "./part-context";
import { PartRefScope } from "./part-ref-scope";
import { listenMotionSettled } from "./motion-settled";
import { noopParts } from "../registry";

const subscribeNone = () => () => {};

/** Forward focus using the mounted part ref on web and the accessibility host on native. */
export function usePartFocus(handle: Ref<{ focus(): void }> | undefined, ref: RefObject<unknown>) {
  const { nativeHost } = useKit();
  useImperativeHandle(
    handle,
    () => ({
      focus() {
        const element = ref.current;
        if (isWeb) (element as { focus?(): void } | null)?.focus?.();
        else if (element) nativeHost?.focusAccessibility?.(element);
      },
    }),
    [ref, nativeHost],
  );
}

export function usePartDisabled(address: string | undefined) {
  const { controller } = useKit();
  return useSyncExternalStore(
    (address && controller?.subscribeDisabledParts) || subscribeNone,
    () => Boolean(address && controller?.isPartDisabled?.(address)),
    () => false,
  );
}

/** The host's reason a disabled part shows under itself, when it is the row's first part with that reason. */
export function usePartDisabledReason(address: string | undefined) {
  const { controller } = useKit();
  return useSyncExternalStore(
    (address && controller?.subscribeDisabledParts) || subscribeNone,
    () => (address ? controller?.disabledReasonAt?.(address) : undefined),
    () => undefined,
  );
}

/** Tell the controller the words a part is drawn with, so its confirmation can name it. */
export function usePartLabel(address: string | undefined, label: string | undefined) {
  const { controller } = useKit();
  useLayoutEffect(
    () => (address && label ? controller?.registerPartLabel?.(address, label) : undefined),
    [address, controller, label],
  );
}

type Measurable = {
  getBoundingClientRect?: () => { x: number; y: number; width: number; height: number };
  measureLayout?: (
    root: unknown,
    success: (x: number, y: number, width: number, height: number) => void,
    failure: () => void,
  ) => void;
};
export function usePart(part = "root", register = true) {
  const { screen, component, item, rev } = usePartContext();
  const { parts, root, controller, visualOnly } = useKit();
  const enabled = register && !visualOnly;
  const registerRef = useContext(PartRefScope);
  const ref = useRef<TamaguiElement>(null);
  const frame = useRef<number | null>(null);
  const revision = useRef(0);
  const address = formatAddress({ screen, component, ...(item ? { item } : {}), part });
  const onLayout = useCallback(() => {
    if (!enabled) return;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const node = ref.current as Measurable | null;
      const origin = root.current as Measurable | null;
      if (!node || !origin) return;
      const requested = revision.current;
      const measure = (x: number, y: number, width: number, height: number) => {
        if (requested === revision.current)
          parts.register({ screen, rev, address, rect: { x, y, width, height } });
      };
      if (node.getBoundingClientRect && origin.getBoundingClientRect) {
        const { x, y, width, height } = node.getBoundingClientRect();
        const base = origin.getBoundingClientRect();
        measure(x - base.x, y - base.y, width, height);
      } else {
        node.measureLayout?.(root.current, measure, () => {});
      }
    });
  }, [parts, root, screen, rev, address, enabled]);
  useEffect(() => {
    if (!enabled || parts === noopParts) return;
    const installed = revision.current;
    return listenMotionSettled(
      root.current,
      () => ref.current,
      () => {
        if (installed === revision.current) onLayout();
      },
    );
  }, [enabled, onLayout, parts, root]);
  useLayoutEffect(
    () => () => {
      revision.current++;
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      if (enabled) parts.unregister({ screen, rev, address });
    },
    [parts, screen, rev, address, enabled],
  );
  useEffect(() => (enabled ? controller?.registerPart(address) : undefined), [controller, address, enabled]);
  useLayoutEffect(
    () => (enabled && ref.current ? registerRef?.(address, ref) : undefined),
    [address, enabled, registerRef],
  );
  return { ref, onLayout, testID: visualOnly ? "" : address };
}
