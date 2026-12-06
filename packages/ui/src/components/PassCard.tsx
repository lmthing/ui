import { z } from "zod";
import * as c from "../catalog";
import * as kit from "../kit";
import { prompt } from "../entry/prompt-PassCard.generated";

export const meta = {
  id: "PassCard",
  status: "ready",
  group: "content",
  purpose: prompt.purpose,
  pick: prompt.pick,
  writeHints: prompt.writeHints,
  region: "body",
  weight: 2,
  tier: "phone",
  realPath: "An issuer-supplied pass saved on the device, not a way to issue credentials.",
  variants: { detail: ["full", "brief"] },
  variantParts: { "detail.brief": { hides: ["root", "label", "value"] } },
  // prettier-ignore
  parts: [
    "root", "frame", "issuer", "title", "member_name", "member_id", "reveal", "reveal_icon", "reveal_label",
    "balance", "expiry", "status", "code", "code_icon", "code_label", "qr", "message",
    "bright", "bright_label", "bright_status", "photo",
  ],
  items: { key: "facts", parts: ["root", "label", "value"], visibleWhen: { detail: "full" } },
  states: ["filled", "empty", "loading", "error"],
  actions: {
    parts: { root: ["press"], reveal: ["toggle"], code: ["copy"], bright: ["toggle"] },
    when: {
      reveal: { canReveal: true },
      code: { scannable: true },
      bright: { scannable: true, bright: true },
    },
    credentialToggles: { reveal: "memberId" },
    scannerBrightness: ["bright"],
  },
  partTiers: { bright: "ok" },
  read: (value, _state, lang): string[] => {
    const input = value as z.output<typeof props>;
    const { balance, pointsLabel, expiresAt, style, used, memberId } = input;
    const { canReveal, scannable } = passControls(input);
    const words = c.wordsFor(lang).passCard;
    return [
      ...(balance === undefined ? [] : [c.numberLine(balance, lang), pointsLabel ?? words.balance]),
      ...(expiresAt ? [c.passExpiryLine(expiresAt, lang)] : []),
      ...(used ? [words.used] : style === "transit" && scannable ? [words.ready] : []),
      ...(canReveal && memberId ? [c.maskedPassId(memberId, lang), words.reveal] : []),
      ...(scannable
        ? [input.codeKind === "barcode" ? words.copy : `${words.copy} (copy the QR payload to the clipboard)`]
        : []),
      ...(scannable && input.bright ? [words.scanner] : []),
    ];
  },
} as const satisfies c.Meta;

// prettier-ignore
export const props = z.strictObject({
  ...c.variantProps(meta.variants),
  photo: c.imageSlotFor(["badge"]).optional(),
  issuer: c.text(28), title: c.text(32), memberName: c.text(24).optional(),
  memberId: c.text(24).meta({ kind: "secret", max: 24 }).optional(), masked: z.boolean().default(true),
  code: c.secret(64).min(1).meta({ kind: "secret", max: 64 }).optional(), codeKind: z.enum(["qr", "barcode"]).default("qr"),
  bright: z.boolean().optional(),
  balance: z.number().optional(), pointsLabel: c.text(20).optional(),
  facts: z.array(z.strictObject({ label: c.text(16), value: c.text(24) })).min(0).max(4).default([]),
  expiresAt: c.isoDate.optional(), used: z.boolean().default(false),
  style: z.enum(["card", "coupon", "code", "transit"]).default("card"),
}).overwrite((value) => ({
  ...value, ...passControls(value),
  reveal: { value: "off" },
  pointsLabel: value.balance === undefined ? undefined : value.pointsLabel,
}));

// prettier-ignore
function passControls({ code, codeKind, used, masked, memberId }: Pick<PassProps, "code" | "codeKind" | "used" | "masked" | "memberId">) {
  const barcode = codeKind === "barcode" ? c.barcodeModules(code) : undefined;
  const invalid = code !== undefined && !used && (!code.trim() ||
    (codeKind === "barcode" ? !barcode || barcode.side > c.component.base.ringLg : /[\uD800-\uDFFF]/u.test(code)));
  return {
    canReveal: masked && !!memberId,
    scannable: !!code && !used && !invalid,
    ...(invalid ? { state: "error" as const } : {}),
  };
}

export function fallback({ cast, lang }: c.FallbackInput): z.input<typeof props> {
  const thing = c.thingOf(cast),
    [item] = c.itemsOf(cast, 1);
  return {
    title: (item && c.titleOf(item, 32, thing)) || c.placeholderTitle(0, lang),
    issuer: (item && c.detailOf(item, 28, thing)) || c.wordsFor(lang).placeholderDetail,
  };
}

export const examples = [
  {
    issuer: "Ledge Plant Club",
    title: "Grower membership",
    memberName: "Mira Cole",
    memberId: "DEMO-0642",
    code: "DEMO:LEDGE-MEMBER",
    facts: [
      { label: "Level", value: "Seedling" },
      { label: "Home nursery", value: "West Greenhouse" },
    ],
  },
  {
    issuer: "Trot",
    title: "First walk voucher",
    style: "coupon",
    code: "DEMO:TROT-OFFER",
    expiresAt: "2027-09-30",
    facts: [{ label: "Includes", value: "One park walk" }],
  },
  { issuer: "Ledge Seed Library", title: "Seed swap pickup", style: "code", code: "DEMO:SEED-SWAP" },
  {
    issuer: "Trot Shuttle",
    title: "Park shuttle pass",
    style: "transit",
    code: "DEMO:TROT-SHUTTLE",
    balance: 4,
    pointsLabel: "Rides left",
  },
  {
    issuer: "Ledge Plant Club",
    title: "Potting bench voucher",
    style: "coupon",
    code: "DEMO:LEDGE-USED",
    used: true,
  },
  {
    issuer: "Ledge Seed Library",
    title: "Seed kit pickup",
    style: "code",
    code: "05120764",
    codeKind: "barcode",
    bright: true,
  },
] satisfies z.input<typeof props>[];

const { choose, write, read } = c.probesFor("PassCard");
export const probes = [
  choose(
    "Put my garden-centre member card on screen with its masked account number and the QR I show at checkout.",
  ),
  choose("Show the room and watering interval of my fern as two plain label-and-value facts.", "KeyValue"),
  write(
    "Show a demo Pine Nursery loyalty membership titled Grower Club for Alex, member ID DEMO-1937 masked, with QR payload DEMO:PINE and 18 points.",
  ),
  {
    ...write(
      "Show a demo Fern Society membership called Grower Club with QR payload DEMO:FERN. Keep the fact Level: Seedling but hide the summary facts from the display.",
    ),
    variant: { axis: "detail", value: "brief" },
  },
  read("Copy the QR payload to my clipboard.", { address: "c1/code", action: "copy" }),
  {
    ...write(
      "Show a demo Pine Nursery pickup pass called Seed Kit. Use the supplied one-dimensional barcode 05120764 (including the leading zero), and offer a bright scanner view.",
    ),
    expectProps: { code: "05120764", codeKind: "barcode", bright: true },
  },
] satisfies c.Probe[];

type PassProps = c.Props<typeof props, typeof meta>;
type Layout = { density: c.ThemeDensity; align: "start" | "center" };
function PassDetails({ input, layout, revealed }: { input: PassProps; layout: Layout; revealed: boolean }) {
  const {
    lang,
    words: { passCard: words },
  } = kit.useWords();
  const loading = kit.useComponentState() === "loading";
  const { canReveal, scannable } = passControls(input);
  // An extension at the row point (trial parts T6b) draws each fact from its contract's props.
  const Fact = kit.usePoint("row");
  return (
    <>
      {PassMember({ input, layout, revealed, loading, canReveal, lang, words })}
      {PassBalance({ input, layout, loading, scannable, lang, words })}
      {PassFacts(input, layout, loading, Fact)}
    </>
  );
}

type PassWords = c.Words["passCard"];
type PassSection = { input: PassProps; layout: Layout; loading: boolean; lang?: string; words: PassWords };

function PassMember({
  input,
  layout,
  revealed,
  loading,
  canReveal,
  lang,
  words,
}: PassSection & { revealed: boolean; canReveal: boolean }) {
  const { memberName, memberId } = input;
  return (
    (memberName || memberId) && (
      <kit.KitContent group="response" {...layout}>
        {loading ? (
          <kit.KitSkeleton
            shape="figure"
            inset="none"
            density={layout.density}
            content={[
              ["body", memberName],
              ["label", memberId && c.maskedPassId(memberId, lang)],
            ]}
          />
        ) : (
          <>
            {memberName && (
              <kit.KitText part="member_name" {...layout}>
                {memberName}
              </kit.KitText>
            )}
            {memberId && (
              <kit.KitText part="member_id" tone="muted" role="label" {...layout}>
                {!canReveal || revealed ? memberId : c.maskedPassId(memberId, lang)}
              </kit.KitText>
            )}
          </>
        )}
        {canReveal &&
          (loading ? (
            <kit.KitSkeleton shape="control" kind="quiet" label={words.reveal} />
          ) : (
            <kit.KitAction
              part="reveal"
              action="toggle"
              value={!revealed}
              icon={revealed ? "lock" : "eye"}
              kind="quiet"
              label={revealed ? words.hide : words.reveal}
            />
          ))}
      </kit.KitContent>
    )
  );
}

function PassBalance({
  input,
  layout,
  loading,
  scannable,
  lang,
  words,
}: PassSection & { scannable: boolean }) {
  const { style, balance, pointsLabel, used, expiresAt } = input;
  return (
    (balance !== undefined || expiresAt || used || (style === "transit" && scannable)) && (
      <kit.KitContent group="response" {...layout}>
        {loading ? (
          <kit.KitSkeleton shape="figure" inset="none" density={layout.density} />
        ) : (
          <>
            {balance !== undefined && (
              <>
                <kit.KitText
                  part="balance"
                  role="number"
                  numberScale={style === "transit" ? "display" : "compact"}
                  {...layout}
                >
                  {c.numberLine(balance, lang)}
                </kit.KitText>
                <kit.KitText part={null} role="label" tone="muted" {...layout}>
                  {pointsLabel ?? words.balance}
                </kit.KitText>
              </>
            )}
            {expiresAt && (
              <kit.KitText part="expiry" role="label" tone="muted" {...layout}>
                {c.passExpiryLine(expiresAt, lang)}
              </kit.KitText>
            )}
            {(used || (style === "transit" && scannable)) && (
              <kit.KitText part="status" role="label" tone={used ? "muted" : "good"} {...layout}>
                {used ? words.used : words.ready}
              </kit.KitText>
            )}
          </>
        )}
      </kit.KitContent>
    )
  );
}

function PassFacts(input: PassProps, layout: Layout, loading: boolean, Fact?: kit.PointView) {
  const { facts } = input;
  return (
    input.detail === "full" &&
    facts.length > 0 && (
      <kit.KitContent group="response" {...layout}>
        <kit.KitGrid arrange="grid" density={layout.density}>
          {facts.map((fact) =>
            loading ? (
              <kit.KitSkeleton
                key={fact.id}
                shape="figure"
                inset="none"
                density={layout.density}
                content={[
                  ["label", fact.label],
                  ["body", fact.value],
                ]}
              />
            ) : Fact ? (
              <Fact key={fact.id} item={fact.id} label={fact.label} value={fact.value} />
            ) : (
              <kit.KitRow item={fact.id} key={fact.id} label={fact.label} inline {...layout}>
                <kit.KitText part="label" role="label" tone="muted" {...layout}>
                  {fact.label}
                </kit.KitText>
                <kit.KitText part="value" {...layout}>
                  {fact.value}
                </kit.KitText>
              </kit.KitRow>
            ),
          )}
        </kit.KitGrid>
      </kit.KitContent>
    )
  );
}

function PassSkeleton(input: PassProps, layout: Layout, scannable: boolean, words: PassWords) {
  const { align, density } = layout;
  return (
    <kit.KitCard padded part="root" density={density}>
      <kit.KitSkeleton
        shape="figure"
        {...(input.photo ? { lead: "box" } : {})}
        content={[
          ["label", input.issuer],
          ["heading", input.title],
        ]}
        inset="none"
        centered={align === "center"}
        density={density}
      />
      <PassDetails input={input} layout={layout} revealed={false} />
      {scannable && (
        <>
          <kit.KitCode
            part={null}
            loading
            label={input.codeKind === "barcode" ? words.barcode : words.qr}
            kind={input.codeKind}
          />
          <kit.KitSkeleton
            shape="control"
            kind="quiet"
            {...(align === "center" && { label: words.copy, full: true })}
          />
          {input.bright && <kit.KitSkeleton shape="control" kind="quiet" label={words.scanner} />}
        </>
      )}
    </kit.KitCard>
  );
}

function PassCode({ input, layout, words }: { input: PassProps; layout: Layout; words: PassWords }) {
  const scanner = kit.useScannerBrightness("bright");
  const active = input.bright === true && scanner.status === "on";
  return (
    <kit.KitContent group="response" align="center" density={layout.density}>
      <kit.KitCode
        part="qr"
        value={input.code!}
        label={input.codeKind === "barcode" ? words.barcode : words.qr}
        kind={input.codeKind}
        scale={active ? "scanner" : "standard"}
      />
      <kit.KitAction
        part="code"
        action="copy"
        value={input.code!}
        copiedLabel={words.copied}
        kind="quiet"
        {...(layout.align === "center"
          ? { label: words.copy, full: true }
          : { icon: "clipboard", a11y: words.copy })}
      />
      {input.bright && (
        <kit.KitScannerToggle
          part="bright"
          label={words.scanner}
          pressed={active}
          disabled={!scanner.available}
        />
      )}
      {input.bright && scanner.status === "failed" && (
        <kit.KitText part="bright_status" role="label" tone="muted" align="center">
          {words.scannerUnavailable}
        </kit.KitText>
      )}
    </kit.KitContent>
  );
}

export function PassCard(input: PassProps) {
  const { screen, component } = kit.usePartContext();
  const state = kit.useComponentState();
  const { scannable, state: invalid } = passControls(input);
  const reveal = kit.useControlValue<unknown>(`${screen}/${component}/reveal`, undefined);
  const {
    words: { passCard: words },
  } = kit.useWords();
  const density = kit.useKit().density;
  const align = input.style === "code" ? "center" : "start";
  const layout = { density, align } as const;
  if (state === "empty" || state === "error" || (state === "filled" && invalid))
    return (
      <kit.KitCard part="root">
        <kit.KitEmpty
          icon={state === "empty" ? "credit_card" : "alert"}
          part="message"
          {...(state !== "empty" && { title: words.invalid })}
          decorativeIcon
        />
      </kit.KitCard>
    );
  if (state === "loading") return PassSkeleton(input, layout, scannable, words);
  return (
    <kit.KitCard
      part="frame"
      padded
      density={density}
      look={input.style === "coupon" && !input.used ? "tinted" : "surface"}
    >
      <kit.KitRow
        part="root"
        role="button"
        label={input.title}
        inline
        density={density}
        leading={input.photo && <kit.KitPhoto photo={input.photo} part="photo" decorative />}
      >
        <kit.KitText part="issuer" role="label" tone="muted" {...layout}>
          {input.issuer}
        </kit.KitText>
        <kit.KitText part="title" role="heading" {...layout}>
          {input.title}
        </kit.KitText>
      </kit.KitRow>
      <PassDetails input={input} layout={layout} revealed={c.credentialToggleOn(reveal, input.memberId)} />
      {scannable && <PassCode input={input} layout={layout} words={words} />}
    </kit.KitCard>
  );
}
