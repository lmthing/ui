import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button, Text, XStack, YStack } from "tamagui";
import {
  flowSlots,
  radius,
  size,
  space,
  type FlowBlueprint,
  type FlowBlueprintId,
  type FlowSlot,
  type ScreenLike,
} from "@lmthing/ui/catalog";
import {
  createInteractionStore,
  type ScreenNavigation,
  type ScreenReturnPoint,
  type ScreenTransition,
} from "@lmthing/ui/kit";
import {
  fillCopy,
  flowFixtures,
  framesFor,
  previewScreen,
  previewSlotProps,
  stateKey,
  type Alternatives,
  type PreviewData,
} from "../../fixtures/flow-blueprints";
import { FlowPhone } from "./FlowPhone";
import { flowWords, readableId } from "./flow-copy";

type Blueprint = FlowBlueprint & { id: FlowBlueprintId };

function readOnlyScreen(screen: ScreenLike): ScreenLike {
  return {
    ...screen,
    components: screen.components.map((entry) => {
      if (entry.c === "Button") return { id: entry.id, c: "Note", text: entry.label, emphasis: "quiet" };
      if (entry.c === "Card" || entry.c === "HandoffReceipt") return { ...entry, goto: undefined };
      if (entry.c === "List" && Array.isArray(entry.rows))
        return { ...entry, rows: (entry.rows as object[]).map((row) => ({ ...row, goto: undefined })) };
      return entry;
    }),
  };
}

function Select({
  label,
  value,
  choose,
  children,
}: {
  label: string;
  value: string;
  choose: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <YStack tag="label" gap={space.xs} flexGrow={1} minWidth={0}>
      <Text color="$muted" fontSize="$label">
        {label}
      </Text>
      <select
        value={value}
        onChange={(event) => choose(event.currentTarget.value)}
        style={{ font: "inherit", minHeight: size.control.md, maxWidth: "100%", borderRadius: radius.sm }}
      >
        {children}
      </select>
    </YStack>
  );
}

export function FlowPlayer({ blueprint }: { blueprint: Blueprint }) {
  const fixture = flowFixtures[blueprint.id];
  const frames = framesFor(blueprint);
  const first = frames[0]!.id;
  type Visit = {
    id: string;
    choices: Alternatives;
    returnPoint?: ScreenReturnPoint | undefined;
    returnToRoleSwitch?: boolean;
  };
  const [path, setPath] = useState<Visit[]>([{ id: first, choices: {} }]);
  const [inspection, inspect] = useState("");
  const [inspectChoices, setInspectChoices] = useState<Alternatives>({});
  const [option, setOption] = useState("");
  const [data, setData] = useState<PreviewData>(fixture.data);
  const [inspectCopy, setInspectCopy] = useState<PreviewData>();
  const [interaction, setInteraction] = useState(createInteractionStore);
  const [transition, setTransition] = useState<ScreenTransition>();
  const navigation = useRef<ScreenNavigation>(null);
  const phone = useRef<HTMLDivElement>(null);
  const roleSwitch = useRef<HTMLElement>(null);
  const visit = path.at(-1)!;
  const active = frames.find(({ id }) => id === (inspection || visit.id))!;
  const live = useSyncExternalStore(interaction.subscribe, () =>
    inspection ? undefined : interaction.get(fixture.liveKey?.(active.id) ?? ""),
  );
  const copy = inspectCopy ?? data;
  const sample = active.state
    ? fixture.states(copy, option)[active.state]
    : fixture.steps(data, option, live)[active.id]!;
  const readOnly = Boolean(inspection && !inspectCopy);
  const example = fixture.examples?.[option];
  const choices = {
    ...(active.id === example?.step ? example.choices : {}),
    ...(inspection ? inspectChoices : visit.choices),
  };
  const screen = previewScreen(
    active.id,
    active.screen,
    sample,
    copy,
    choices,
    !inspection && !sample.settled && !sample.handoff && path.length > 1,
  );
  const receivingRole = sample.handoff && frames.find(({ id }) => id === sample.handoff)?.role;
  const showRoleSwitch = !inspection && Boolean(sample.handoff && receivingRole);

  function clearControls(prefix: string) {
    const keys = Object.keys(interaction.snapshot(prefix.split("/")[0]!)).filter((key) =>
      key.startsWith(prefix),
    );
    if (keys.length) interaction.setMany(Object.fromEntries(keys.map((key) => [key, undefined])));
  }

  function updateLayout(slot: FlowSlot, index: number) {
    const next = { ...choices, [slot]: index };
    if (inspection) setInspectChoices(next);
    else {
      const resolved = fixture.resolveLink?.({ screen, data, option, address: "", get: interaction.get });
      if (resolved?.data) setData(resolved.data);
      clearControls(`${active.id}/${slot}/`);
      setPath([...path.slice(0, -1), { ...visit, choices: next }]);
    }
  }

  function openInspection(id: string, copy?: PreviewData) {
    inspect(id);
    setInspectCopy(copy);
    setInspectChoices({});
    setTransition(undefined);
  }

  function reset(nextOption = option) {
    openInspection("");
    setOption(nextOption);
    const example = fixture.examples?.[nextOption];
    setPath([
      ...(example?.from ? [{ id: example.from, choices: {} }] : []),
      { id: example?.step ?? fixture.start?.(nextOption) ?? first, choices: example?.choices ?? {} },
    ]);
    setData(example?.data ?? fixture.data);
    setInteraction(createInteractionStore());
  }

  function focusPhone() {
    requestAnimationFrame(() => phone.current?.focus());
  }

  function restart() {
    reset();
    focusPhone();
  }

  function remember(address: string, returnToRoleSwitch = false): Visit {
    return {
      ...visit,
      returnPoint: navigation.current?.getReturnPoint(address || undefined),
      returnToRoleSwitch,
    };
  }

  function returnTo(index: number) {
    const source = path[index];
    if (!source) return;
    openInspection("");
    setPath(path.slice(0, index + 1));
    setTransition(
      navigation.current?.prepare({
        kind: "back",
        to: source.id,
        ...(source.returnPoint ? { restore: source.returnPoint } : {}),
      }),
    );
    if (source.returnToRoleSwitch) requestAnimationFrame(() => roleSwitch.current?.focus());
  }

  function follow(goto: string, address: string) {
    if (goto === "back") return returnTo(path.length - 2);
    if (inspectCopy) {
      const previous = path.map(({ id }) => id).lastIndexOf(goto);
      if (previous !== -1) return returnTo(previous);
    }
    const target = frames.find(({ id }) => id === goto);
    if (!target) return;
    const resolved = !inspection
      ? fixture.resolveLink?.({ screen, data, address, goto, option, get: interaction.get })
      : undefined;
    if (resolved?.data) setData(resolved.data);
    if (resolved?.clear) clearControls(resolved.clear);
    if (resolved?.inspect) {
      const field = resolved.fieldError;
      if (field) interaction.setMany({ [field.address + "/$error"]: field.message });
      setPath([...path.slice(0, -1), remember(field?.address ?? resolved.returnFocus ?? address)]);
      openInspection(stateKey(resolved.inspect), resolved.copy ?? data);
      focusPhone();
      return;
    }
    if (resolved?.returnTo) {
      const previous = path.map(({ id }) => id).lastIndexOf(resolved.returnTo);
      if (previous !== -1) return returnTo(previous);
    }
    if (!inspection && goto === visit.id) return;
    setPath([...path.slice(0, -1), remember(address, sample.handoff === goto), { id: goto, choices: {} }]);
    openInspection("");
    // Only a settled sample receipt can play the kit's acknowledgement cue.
    if (!inspection && !target.state && target.screen.motion === "record_arrive") {
      const nextData = resolved?.data ?? data;
      const nextFrame = fixture.steps(nextData, option)[goto]!;
      const next = previewScreen(goto, target.screen, nextFrame, nextData, {}, true);
      const receipt = next.components.find(({ c, phase }) => c === "HandoffReceipt" && phase === "received");
      if (nextFrame.settled && receipt) {
        const { id, reference, fromRole, toRole } = receipt;
        if (typeof reference === "string" && typeof fromRole === "string" && typeof toRole === "string")
          setTransition(
            navigation.current?.prepare({
              kind: "record",
              to: goto,
              address,
              record: { component: id, reference, fromRole, toRole },
            }),
          );
      }
    }
    focusPhone();
  }

  function handleSend(text: string, address: string) {
    if (inspection || !fixture.resolveSend) return;
    const resolved = fixture.resolveSend({
      screen,
      data,
      text,
      address,
      option,
      get: interaction.get,
    });
    if (!resolved) return;
    const nextData = resolved.data ?? data;
    if (resolved.data) setData(resolved.data);
    if (resolved.clear) clearControls(resolved.clear);
    if (resolved.set) interaction.setMany(resolved.set);
    if (resolved.inspect) {
      setPath([...path.slice(0, -1), remember(resolved.returnFocus ?? address)]);
      openInspection(stateKey(resolved.inspect), resolved.copy ?? nextData);
      focusPhone();
      return;
    }
    if (resolved.goto) {
      const target = frames.find(({ id }) => id === resolved.goto);
      if (!target || resolved.goto === visit.id) return;
      setPath([
        ...path.slice(0, -1),
        remember(address, sample.handoff === resolved.goto),
        { id: resolved.goto, choices: {} },
      ]);
      openInspection("");
      if (!target.state && target.screen.motion === "record_arrive") {
        const nextFrame = fixture.steps(nextData, option)[resolved.goto]!;
        const next = previewScreen(resolved.goto, target.screen, nextFrame, nextData, {}, true);
        const receipt = next.components.find(
          ({ c, phase }) => c === "HandoffReceipt" && phase === "received",
        );
        if (nextFrame.settled && receipt) {
          const { id, reference, fromRole, toRole } = receipt;
          if (typeof reference === "string" && typeof fromRole === "string" && typeof toRole === "string")
            setTransition(
              navigation.current?.prepare({
                kind: "record",
                to: resolved.goto,
                address,
                record: { component: id, reference, fromRole, toRole },
              }),
            );
        }
      }
      focusPhone();
    }
  }

  return (
    <YStack gap={space.md} data-flow-player={blueprint.id}>
      <YStack paddingHorizontal={space.md} gap={space.sm}>
        <XStack gap={space.sm} alignItems="center" justifyContent="space-between">
          <Text color="$muted" fontSize="$caption">
            {flowWords.simulation}
          </Text>
          <Button minHeight={size.control.md} onPress={restart}>
            {flowWords.restart}
          </Button>
        </XStack>
        <XStack gap={space.sm} flexWrap="wrap">
          {(fixture.options || fixture.examples) && (
            <Select label={flowWords.option} value={option} choose={reset}>
              <option value="">{flowWords.defaultOption}</option>
              {Object.entries(fixture.options ?? {}).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
              {Object.entries(fixture.examples ?? {}).map(([id, { label }]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </Select>
          )}
          <Select label={flowWords.inspect} value={inspection} choose={openInspection}>
            <option value="">{flowWords.play}</option>
            <optgroup label={flowWords.stepGroup}>
              {frames
                .filter(({ state }) => !state)
                .map(({ id, role, screen }) => (
                  <option
                    key={id}
                    value={id}
                  >{`${readableId(role!)} · ${fillCopy(screen.copy.title, data)}`}</option>
                ))}
            </optgroup>
            <optgroup label={flowWords.stateGroup}>
              {frames.flatMap(({ id, state }) =>
                state ? (
                  <option key={id} value={id}>
                    {flowWords.states[state]}
                  </option>
                ) : (
                  []
                ),
              )}
            </optgroup>
          </Select>
          {flowSlots.map((slot) => {
            const alternatives = active.screen.slots[slot];
            if (!alternatives || alternatives.length === 1) return null;
            return (
              <Select
                key={slot}
                label={`${readableId(slot)} ${flowWords.layout.toLowerCase()}`}
                value={String(choices[slot] ?? 0)}
                choose={(value) => updateLayout(slot, Number(value))}
              >
                {alternatives.map(({ component }, index) => (
                  <option
                    key={index}
                    value={index}
                    disabled={
                      !previewSlotProps(slot, active.screen, sample, copy, { ...choices, [slot]: index })
                    }
                  >
                    {component}
                  </option>
                ))}
              </Select>
            );
          })}
        </XStack>
      </YStack>
      <YStack>
        {(active.role || readOnly) && (
          <Text paddingHorizontal={space.gutter} color="$muted" fontSize="$caption" role="status">
            {[
              active.role && readableId(active.role),
              readOnly && flowWords.readOnly,
              !readOnly && sample.settled && flowWords.settled,
            ]
              .filter(Boolean)
              .join(" · ")}
          </Text>
        )}
        <div ref={phone} tabIndex={-1} role="group" aria-label={screen.title} data-flow-frame={active.id}>
          <FlowPhone
            compact={showRoleSwitch}
            blueprint={active.screen}
            screen={readOnly ? readOnlyScreen(screen) : screen}
            interaction={readOnly ? undefined : interaction}
            onLink={readOnly ? undefined : follow}
            onSend={readOnly ? undefined : handleSend}
            navigationRef={navigation}
            navigationTransition={transition}
          />
        </div>
        {showRoleSwitch && receivingRole && (
          <XStack paddingHorizontal={space.gutter} justifyContent="flex-end">
            <Button
              ref={(node) => {
                roleSwitch.current = node instanceof HTMLElement ? node : null;
              }}
              minHeight={size.control.md}
              onPress={() => follow(sample.handoff!, "")}
            >
              {flowWords.switchRole(receivingRole.replaceAll("_", " "))}
            </Button>
          </XStack>
        )}
      </YStack>
    </YStack>
  );
}
