import { useMemo, useState, type ReactNode } from "react";
import { XStack } from "tamagui";
import { webActivation } from "../../a11y";
import { useKit } from "../../provider";

/** An opaque handle to one contained value: a part passes it to `KitSwitch` and can do nothing else with it. */
export type KitLocal = Readonly<Record<never, never>>;

const setters = new WeakMap<KitLocal, (value: string | undefined) => void>();

/**
 * Contained state for a trial part or extension (trial parts T6, behaviour tier 2): a value that lives inside the
 * part and never reaches records, the host or the agent (expand and collapse, a toggle between two views, a local
 * filter). Returns the value and a handle only `KitSwitch` can change it through; a boolean flips, a word is set.
 */
export function useKitState<T extends boolean | string>(initial: T): readonly [T, KitLocal] {
  const [value, setValue] = useState<T>(initial);
  const handle = useMemo(() => {
    const local: KitLocal = Object.freeze(Object.create(null) as KitLocal);
    setters.set(local, (next) =>
      setValue((current) => (typeof current === "boolean" ? !current : (next ?? current)) as T),
    );
    return local;
  }, []);
  return [value, handle] as const;
}

type KitSwitchProps = {
  /** The handle from `useKitState`. */
  local: KitLocal;
  /** The word to set; without it a yes-or-no value flips. */
  value?: string;
  /** What a screen reader says for the switch. */
  label: string;
  /** Shown as chosen (a word switch whose word is the current value, an open disclosure). */
  selected?: boolean;
  children: ReactNode;
};

/**
 * A press that changes only a part's contained value. It has no address and sends nothing to the host: the
 * controller, the agent and the records never see it. Inert in agent mode.
 */
export function KitSwitch({ local, value, label, selected, children }: KitSwitchProps) {
  const kit = useKit();
  const set = setters.get(local);
  const press = set && !kit.environment.agentMode ? () => set(value) : undefined;
  return (
    <XStack
      alignItems="center"
      accessibilityRole="button"
      accessibilityLabel={label}
      {...(selected !== undefined ? { accessibilityState: { selected } } : {})}
      {...(press ? { onPress: press, cursor: "pointer", ...webActivation(press, true) } : {})}
    >
      {children}
    </XStack>
  );
}
