import {
  wordsFor,
  probesFor,
  detailOf,
  itemsOf,
  photoOrImage,
  placeholderTitle,
  text,
  thingOf,
  titleOf,
  type FallbackInput,
  type Meta,
  type Probe,
  type Props,
  type ThemeDensity,
  variantProps,
} from "../catalog";
import { z } from "zod";
import {
  KitBlock,
  KitCard,
  KitPhoto,
  KitSkeleton,
  KitText,
  useComponentState,
  useWords,
  useKit,
} from "../kit";
import { prompt } from "../entry/prompt-Profile.generated";

export const meta = {
  id: "Profile",
  group: "content",
  purpose: prompt.purpose,
  pick: prompt.pick,
  writeHints: prompt.writeHints,
  region: "top",
  weight: 2,
  tier: "phone",
  realPath: "The identity and photo of one thing in the on-device database.",
  variants: {
    detail: ["full", "brief"],
    media: ["thumb", "none"],
  },
  variantParts: { "detail.brief": { hides: ["meta"] }, "media.none": { hides: ["photo"] } },
  parts: ["root", "photo", "name", "meta"],
  states: ["filled", "loading"],
} as const satisfies Meta;

export const props = z
  .strictObject({
    ...variantProps(meta.variants),
    name: text(32),
    meta: text(48).optional(),
    photo: photoOrImage(["avatar", "pet", "plant"]).optional(),
  })
  .overwrite((value) => ({
    ...value,
    ...(value.detail === "brief" ? { meta: undefined } : {}),
    ...(value.media === "none" ? { photo: undefined } : {}),
  }));

export function fallback({ cast, lang }: FallbackInput): z.input<typeof props> {
  const { placeholderDetail } = wordsFor(lang);

  const item = itemsOf(cast, 1, cast.items[0]?.type)[0];
  const thing = thingOf(cast, item?.type);
  return {
    name: (item && titleOf(item, 32, thing)) || placeholderTitle(0, lang),
    meta: (item && detailOf(item, 48, thing)) || placeholderDetail,
  };
}

const monstera = { name: "Monstera", meta: "Living room", photo: "lib:plants" };
const clover = { name: "Clover", meta: "Beagle · 4 years", photo: "lib:dogs" };
export const examples = [
  monstera,
  { ...clover },
  clover,
  { ...monstera },
  { ...monstera, detail: "brief" },
  { ...monstera, media: "none" },
  { name: "Avery Morgan", meta: "Walk coordinator" },
] satisfies z.input<typeof props>[];

const { choose, write } = probesFor("Profile");
export const probes = [
  choose("At the top of my dog's page, show her picture, name and breed so I know whose page this is"),
  choose("Show a short tappable summary of one plant so I can open its details", "Card"),
  write(
    "Introduce Clover at the top of her page with her picture above her name and Beagle · 4 years underneath",
  ),
  {
    ...write(
      'Show Clover’s name with her lib:dogs portrait in the usual layout. Save "Beagle" as her supporting detail, but do not display that line.',
    ),
    variant: { axis: "detail", value: "brief" },
  },
] satisfies Probe[];

type ProfileProps = Props<typeof props, typeof meta>;

function ProfileLoading({
  meta: supporting,
  photo,
  media,
  density,
}: ProfileProps & { density: ThemeDensity }) {
  const { lang, words } = useWords();
  const heading = placeholderTitle(0, lang);
  const secondary = supporting ? words.placeholderDetail : undefined;
  return (
    <KitCard style="plain" part="root" density={density}>
      <KitSkeleton
        shape="rows"
        inset="md"
        density={density}
        lead={media === "none" ? "none" : "box"}
        items={[
          {
            photo: media === "none" ? undefined : (photo ?? heading),
            roundLead: true,
            lines: [
              { role: "heading", text: heading },
              ...(secondary ? [{ role: "body" as const, text: secondary }] : []),
            ],
          },
        ]}
      />
    </KitCard>
  );
}

export function Profile(input: ProfileProps) {
  const { name, meta: supporting, photo, media } = input;
  const density = useKit().density;
  const state = useComponentState();
  if (state === "loading") return <ProfileLoading {...input} density={density} />;
  const lead =
    media === "none" ? undefined : (
      <KitPhoto photo={photo} monogram={name} shape="round" part="photo" label={name} decorative={!photo} />
    );
  const lines = (
    <>
      <KitText role="heading" part="name" density={density}>
        {name}
      </KitText>
      {supporting && (
        <KitText role="body" tone="muted" part="meta" density={density}>
          {supporting}
        </KitText>
      )}
    </>
  );
  return (
    <KitBlock
      label={name}
      lineRole="heading"
      leadingAlign="row"
      centerContent
      leading={lead}
      density={density}
    >
      {lines}
    </KitBlock>
  );
}
