import { YStack } from "tamagui";
import {
  component,
  signatures,
  size,
  space,
  type FlowScreenBlueprint,
  type ThemeChoice,
} from "@lmthing/ui/catalog";
import { PhoneScreen, type PhoneScreenProps } from "@lmthing/ui/kit";
import { resolvePhoto } from "../photos";

export const flowTheme = { preset: "calm", mode: "light", accent: "moss" } satisfies ThemeChoice;

export function FlowPhone({
  blueprint,
  compact,
  screen,
  onLink,
  onSend,
  interaction,
  navigationRef,
  navigationTransition,
}: Pick<
  PhoneScreenProps,
  "screen" | "onLink" | "onSend" | "interaction" | "navigationRef" | "navigationTransition"
> & {
  blueprint: FlowScreenBlueprint;
  compact?: boolean;
}) {
  const motion =
    blueprint.motion && screen.components.some(({ c }) => c === signatures[blueprint.motion!].component)
      ? blueprint.motion
      : undefined;
  const tall =
    screen.components.some(({ c }) => c === "Calendar") ||
    (screen.components.some(({ c }) => c === "Success") &&
      screen.components.some(({ c, summary }) => c === "HandoffReceipt" && Boolean(summary))) ||
    (screen.components.some(({ id }) => id === "highlight") &&
      screen.components.some(({ id }) => id === "collection"));
  const hasComposer = screen.components.some(({ c }) => c === "Composer");
  const hasBottomAction =
    hasComposer ||
    screen.components.some(({ c, emphasis }) => (c === "Button" && emphasis !== "quiet") || c === "Actions");
  const context = screen.components.some(({ id }) => id === "context");
  const actionsWithBody =
    screen.components.some(({ id }) => id === "actions") &&
    screen.components.some(({ id }) => id === "facts" || id === "related");
  const extra = compact
    ? hasComposer
      ? size.control.md * 12
      : actionsWithBody
        ? size.control.md * 4
        : context
          ? 4 * space.xl
          : space.md
    : size.control.md * (tall ? (hasComposer ? 11 : hasBottomAction ? 9 : 6) : hasComposer ? 7 : 4);
  const factRows = screen.components.reduce(
    (count, entry) => count + (entry.c === "KeyValue" && Array.isArray(entry.pairs) ? entry.pairs.length : 0),
    0,
  );
  const height =
    component.Gallery.flowHeight +
    extra +
    (compact && factRows ? factRows * (size.control.md + space.md) + space.lg : 0);
  return (
    <YStack height={height} width="100%" backgroundColor="$bg" data-flow-phone={screen.id}>
      <PhoneScreen
        {...{ screen, onLink, onSend, interaction, navigationRef, navigationTransition }}
        theme={flowTheme}
        resolvePhoto={(ref) => resolvePhoto(ref, flowTheme)}
        interactive={Boolean(onLink)}
        signature={motion}
        cue={motion ? 1 : 0}
        navigationMotion="cut"
        reduceMotion={onLink ? undefined : true}
      />
    </YStack>
  );
}
