import { useRef, useState, type ReactNode } from "react";
import { Button, Text, XStack, YStack } from "tamagui";
import {
  flowSlots,
  radius,
  size,
  space,
  type FlowBlueprint,
  type FlowBlueprintId,
} from "@lmthing/ui/catalog";
import { createInteractionStore } from "@lmthing/ui/kit";
import {
  fillCopy,
  flowFixtures,
  framesFor,
  previewScreen,
  stateKey,
  type Alternatives,
  type PreviewData,
} from "../../fixtures/flow-blueprints";
import { FlowPhone } from "./FlowPhone";
import { flowWords, readableId } from "./flow-copy";

type Blueprint = FlowBlueprint & { id: FlowBlueprintId };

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
  const [path, setPath] = useState([first]);
  const [inspection, inspect] = useState("");
  const [choices, setChoices] = useState<Alternatives>({});
  const [option, setOption] = useState("");
  const [data, setData] = useState<PreviewData>(fixture.data);
  const [inspectCopy, setInspectCopy] = useState<PreviewData>();
  const [interaction, setInteraction] = useState(createInteractionStore);
  const phone = useRef<HTMLDivElement>(null);
  const active = frames.find(({ id }) => id === (inspection || path.at(-1)))!;
  const sample = active.state ? fixture.states[active.state] : fixture.steps(data, option)[active.id]!;
  const screen = previewScreen(
    active.id,
    active.screen,
    sample,
    inspectCopy ?? data,
    choices,
    !inspection && path.length > 1,
  );

  function openInspection(id: string, copy?: PreviewData) {
    inspect(id);
    setInspectCopy(copy);
    setChoices({});
  }

  function reset(nextOption = option) {
    openInspection("");
    setOption(nextOption);
    setPath([first]);
    setData(fixture.data);
    setInteraction(createInteractionStore());
  }

  function follow(goto: string, address: string) {
    if (goto === "back") {
      setPath(path.slice(0, -1));
    } else {
      if (!frames.some(({ id }) => id === goto)) return;
      const resolved = !inspection
        ? fixture.resolveLink?.({ screen, data, address, get: interaction.get })
        : undefined;
      if (resolved?.inspect) {
        openInspection(stateKey(resolved.inspect), resolved.copy);
        requestAnimationFrame(() => phone.current?.focus());
        return;
      }
      if (resolved?.data) setData(resolved.data);
      if (goto !== path.at(-1)) setPath([...path, goto]);
      openInspection("");
    }
    setChoices({});
    requestAnimationFrame(() => phone.current?.focus());
  }

  return (
    <YStack gap={space.md} data-flow-player={blueprint.id}>
      <YStack paddingHorizontal={space.md} gap={space.sm}>
        <XStack gap={space.sm} alignItems="center" justifyContent="space-between">
          <Text color="$muted" fontSize="$caption">
            {flowWords.simulation}
          </Text>
          <Button minHeight={size.control.md} onPress={() => reset()}>
            {flowWords.restart}
          </Button>
        </XStack>
        <XStack gap={space.sm} flexWrap="wrap">
          {Object.keys(blueprint.options).some(
            (key) => fixture.options && Object.hasOwn(fixture.options, key),
          ) && (
            <Select label={flowWords.option} value={option} choose={reset}>
              <option value="">{flowWords.defaultOption}</option>
              {Object.entries(fixture.options ?? {}).map(([id, label]) => (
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
                choose={(value) => setChoices({ ...choices, [slot]: Number(value) })}
              >
                {alternatives.map(({ component }, index) => (
                  <option key={index} value={index}>
                    {component}
                  </option>
                ))}
              </Select>
            );
          })}
        </XStack>
      </YStack>
      <div ref={phone} tabIndex={-1} role="group" aria-label={screen.title} data-flow-frame={active.id}>
        <FlowPhone blueprint={active.screen} screen={screen} interaction={interaction} onLink={follow} />
      </div>
    </YStack>
  );
}
