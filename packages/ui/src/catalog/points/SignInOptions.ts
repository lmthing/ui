import { z } from "zod";
import { screenId, text } from "../props";
import { itemsHost, pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `SignInOptions`' point (trial parts T6b): `option` draws one way to sign in: the provider and its name as the
 * component words it. Its one event is the option's own press, which opens the sign-in screen.
 */
export const signInOptionsPoints = {
  component: "SignInOptions",
  points: {
    option: {
      scope: "SignInOptions",
      props: z.strictObject({
        item,
        provider: z.enum(["apple", "google", "email", "phone"]),
        label: text(32),
        goto: screenId,
      }),
      events: { press: { part: "root", action: "press", item: true } },
      samples: [
        { item: "r1", provider: "email", label: "Continue with email", goto: "sign_in_email" },
        { item: "r2", provider: "phone", label: "Continue with phone", goto: "sign_in_phone" },
      ],
      host: (sample) => {
        const others = ["apple", "google", "email", "phone"].filter(
          (provider) => provider !== sample.provider,
        );
        return itemsHost("items", sample, { provider: sample.provider, goto: sample.goto }, (at) => ({
          provider: others[at],
          goto: `sign_in_${at + 1}`,
        }));
      },
    },
  },
} as const satisfies PointTable;
