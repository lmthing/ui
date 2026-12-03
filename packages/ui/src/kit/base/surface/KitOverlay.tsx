import type { ReactNode } from "react";
import { isWeb, ScrollView, YStack } from "tamagui";
import { useModalFocus } from "../../a11y";
import { useKit } from "../../provider";
import { component, motionProfiles, zIndex } from "../../../catalog";
import { useReveal } from "../../motion";
import { announceMotionSettled } from "../../part";

/** A modal inside its screen, with keyboard focus contained and restored when dismissed. */
export function KitOverlay({
  children,
  label,
  returnTo,
  onDismiss,
}: {
  children: ReactNode;
  label: string;
  returnTo?: string;
  onDismiss(): void;
}) {
  const { environment, motion } = useKit();
  const panel = useModalFocus(onDismiss, returnTo);
  const profile = motionProfiles[motion];
  const still = environment.agentMode || environment.reduceMotion;
  const progress = useReveal("open", !still, {
    spring: profile.spring,
    done: () => {
      if (isWeb && panel.current) announceMotionSettled(panel.current as HTMLElement);
    },
  });
  return (
    <YStack
      position="absolute"
      top={0}
      bottom={environment.keyboardHeight}
      left={0}
      right={0}
      justifyContent="flex-end"
      zIndex={zIndex.overlay}
    >
      <YStack
        position="absolute"
        top={0}
        bottom={0}
        left={0}
        right={0}
        backgroundColor="$text"
        opacity={component.base.skeletonOpacity}
        onPress={onDismiss}
        aria-hidden
      />
      <YStack
        ref={panel}
        role="dialog"
        aria-modal
        aria-label={label}
        maxHeight="90%"
        {...(isWeb ? { tabIndex: -1 } : {})}
        y={still ? 0 : profile.sheet * (1 - progress)}
      >
        <ScrollView>{children}</ScrollView>
      </YStack>
    </YStack>
  );
}
