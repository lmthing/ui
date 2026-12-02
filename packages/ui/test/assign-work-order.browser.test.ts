import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath, URL } from "node:url";
import type { Browser, Page } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";
import { flowBlueprints, flowSlots } from "@lmthing/ui/catalog";
import { galleryConfig, launchChrome } from "../scripts/look";

let server: ViteDevServer;
let browser: Browser;
let page: Page;
const errors: string[] = [];
const evidence = process.env.FLOW_EVIDENCE === "1";
const directory = fileURLToPath(new URL("../shots/assign_work_order/", import.meta.url));
const phone = () => page.locator("[data-flow-phone]");
const at = (id: string) => page.locator(`[data-flow-phone="${id}"]`).waitFor();
const act = (name: string) =>
  (name.startsWith("Switch to")
    ? page.getByRole("button", { name, exact: true })
    : phone().getByText(name, { exact: true })
  ).click();

beforeAll(async () => {
  server = await createServer(galleryConfig(0));
  await server.listen();
  browser = await launchChrome();
  if (evidence) await mkdir(directory, { recursive: true });
}, 90_000);
beforeEach(async () => {
  errors.length = 0;
  page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(8_000);
  page.on("pageerror", (error) => errors.push(error.message));
});
afterEach(async () => {
  await page?.close();
  expect(errors).toEqual([]);
});
afterAll(async () => {
  await browser?.close();
  await server?.close();
});

async function open(option = "") {
  await page.goto(`${server.resolvedUrls!.local[0]}?flows=assign_work_order`);
  await at("queue");
  if (option) await page.getByLabel("Sample path").selectOption(option);
}

async function start(option = "") {
  await open(option);
  for (const action of [
    "Open work order",
    "Assign & dispatch",
    "Switch to technician sample",
    "Open work order",
    "Accept dispatch",
    "Start work",
  ])
    await act(action);
  await at("execute");
}

async function shot(name: string) {
  if (evidence) await phone().screenshot({ path: `${directory}${name}.png` });
}

test("plays assignment, candidate choice, acknowledgement and completion on one reference", async () => {
  await open();
  await act("Open work order");
  await act("Sam Rivera");
  await act("Assign & dispatch");
  await at("dispatched");
  await phone().getByText("Sam Rivera", { exact: true }).waitFor();
  expect(await phone().locator("[data-record-arrival]").count()).toBe(0);
  await act("Switch to technician sample");
  await act("Open work order");
  await act("Accept dispatch");
  await at("accepted");
  await shot("played-accepted");
  await act("Start work");
  await act("Complete work");
  await at("completed");
  await phone().getByTestId("completed/highlight/receipt").getByText("WO-412", { exact: true }).waitFor();
  await act("View status");
  await at("status");
  await phone().getByText("Sam Rivera", { exact: true }).waitFor();
});

test("requires procedure checks and sign-off without losing checks after refusal", async () => {
  await start("structured_execution");
  await act("Required checks");
  await act("Log work");
  await at("state_refusal");
  await shot("played-procedure-refusal");
  await act("Review requirements");
  await at("procedure");
  for (const checkbox of await phone().getByRole("checkbox").all()) await checkbox.click();
  await act("Log work");
  await at("log_work");
  await act("Review sign-off");
  await act("Complete & sign off");
  await at("state_refusal");
  await act("Review requirements");
  await phone().getByRole("textbox", { name: "Sign-off reference" }).fill("SIGN-412");
  await act("Complete & sign off");
  await at("completed");
  await shot("played-completed");
});

test("retains partial work and names both owners across a parts hold and reassignment", async () => {
  await start("parts_hold");
  await act("Put on hold");
  await phone().getByRole("textbox", { name: "Parts blocker" }).fill("Valve arrives Friday");
  await act("Save blocker");
  await at("waiting_parts");
  await act("Switch to dispatcher sample");
  await act("Reassign");
  await phone()
    .getByText(/25 minutes · 1 valve/)
    .waitFor();
  await act("Sam Rivera");
  await act("Transfer work");
  await at("transferred");
  await phone().getByText("Alex Morgan", { exact: true }).waitFor();
  await phone().getByText("Sam Rivera", { exact: true }).waitFor();
  expect(await phone().locator("[data-record-arrival]").count()).toBe(0);
  await shot("played-transferred");
  await act("Switch to technician sample");
  await act("Open work order");
  await phone()
    .getByText(/Valve arrives Friday; retained 25 minutes · 1 valve/)
    .waitFor();
  await shot("played-transfer-received");
  await act("Accept dispatch");
  await phone()
    .getByText(/On hold: Valve arrives Friday.*Resume when parts arrive/)
    .waitFor();
  expect(
    await phone()
      .getByText(/Ready to start/)
      .count(),
  ).toBe(0);
  await shot("played-transfer-acknowledged");
  await act("Resume work");
  await at("execute");
});

test("keeps assignment recoverable after a failed save and refuses off-duty dispatch", async () => {
  await open("assignment_error");
  await act("Open work order");
  await act("Sam Rivera");
  const sourceScroll = await phone().evaluate((root) =>
    Array.from(root.querySelectorAll<HTMLElement>("*"))
      .filter((n) => /auto|scroll/.test(getComputedStyle(n).overflowY))
      .map((n) => {
        n.scrollTop = n.scrollHeight;
        return n.scrollTop;
      }),
  );
  expect(sourceScroll.some((value) => value > 0)).toBe(true);
  await act("Assign & dispatch");
  await at("state_error");
  await phone().getByText("Unassigned", { exact: true }).waitFor();
  expect(await phone().getByText("Sam Rivera", { exact: true }).count()).toBe(0);
  await shot("played-save-error");
  await act("Review retained work");
  await at("assign");
  expect(
    await page.evaluate(() => document.activeElement?.closest("[data-testid]")?.getAttribute("data-testid")),
  ).toBe("assign/actions/root");
  const returnedScroll = await phone().evaluate((root) =>
    Array.from(root.querySelectorAll<HTMLElement>("*"))
      .filter((n) => /auto|scroll/.test(getComputedStyle(n).overflowY))
      .map((n) => n.scrollTop),
  );
  expect(returnedScroll).toEqual(sourceScroll);
  if (evidence)
    await writeFile(
      `${directory}error-return.json`,
      JSON.stringify({ focus: "assign/actions/root", sourceScroll, returnedScroll }, null, 2),
    );
  await shot("played-save-return");
  await act("Assign & dispatch");
  await at("dispatched");
  await phone().getByText("Sam Rivera", { exact: true }).waitFor();
  await open("shift_check_in");
  await act("Open work order");
  await act("Checked out");
  await act("Confirm availability");
  await at("state_refusal");
  await act("Review requirements");
  expect(
    await page.evaluate(() => document.activeElement?.closest("[data-testid]")?.getAttribute("data-testid")),
  ).toBe("check_in/actions/root");
  await act("Checked in");
  await act("Confirm availability");
  await at("assign");
});

test("plays intake triage and propagates effective priority", async () => {
  await open("intake_triage");
  await act("Open work order");
  await phone().getByRole("textbox", { name: "Asset and issue" }).fill("Pump P-12 leaking into north aisle");
  await act("Submit request");
  await act("Switch to dispatcher sample");
  await phone().getByText("Pump P-12 leaking into north aisle", { exact: true }).waitFor();
  await act("Emergency");
  await act("Triage & assign");
  await at("assign");
  await phone().getByText("Emergency", { exact: true }).waitFor();
  for (const action of [
    "Assign & dispatch",
    "Switch to technician sample",
    "Open work order",
    "Accept dispatch",
    "Start work",
  ])
    await act(action);
  await phone().getByText("Emergency", { exact: true }).waitFor();
  expect(
    await phone()
      .getByText(/High priority/)
      .count(),
  ).toBe(0);
  await shot("played-emergency");
});

test("plays List alternatives, off-duty recovery and a saved cycle", async () => {
  await open("unavailable");
  await page.getByLabel("collection layout", { exact: false }).selectOption({ label: "List" });
  await phone().getByText("Unassigned · High", { exact: true }).waitFor();
  await act("Repair circulation pump");
  await act("Assign & dispatch");
  await at("state_refusal");
  await act("Review requirements");
  await act("Sam Rivera");
  await act("Assign & dispatch");
  await act("Switch to technician sample");
  await page.getByLabel("collection layout", { exact: false }).selectOption({ label: "List" });
  await act("Repair circulation pump");
  await at("acknowledge");
  await shot("played-list-recovery");
  await start("cycle_rollover");
  await act("Next cycle");
  await phone().getByRole("textbox", { name: "Next cycle" }).fill("Cycle 12 · Next Monday");
  await act("Save next cycle");
  await at("assigned");
  await phone().getByText("Cycle 12 · Next Monday", { exact: true }).waitFor();
  await phone().getByText("Scheduled", { exact: true }).waitFor();
  await shot("played-rollover");
});

test("retains overlong cycle drafts and accepts the shared queue boundary", async () => {
  await start("cycle_rollover");
  await act("Next cycle");
  const input = phone().getByRole("textbox", { name: "Next cycle" });
  for (const invalid of ["", "Cycle 12 · Monday 16 September", "C".repeat(33)]) {
    await input.fill(invalid);
    await act("Save next cycle");
    await at("state_error");
    await phone().getByText("Today · 10:00–11:30", { exact: true }).waitFor();
    await phone()
      .getByText(invalid ? "Shorten the cycle label to fit both work queues." : "Enter a cycle label.", {
        exact: true,
      })
      .waitFor();
    await shot(invalid ? "played-cycle-length-error" : "played-cycle-empty-error");
    await act("Review retained work");
    await at("rollover");
    expect(await input.inputValue()).toBe(invalid);
  }
  const valid = "C".repeat(27);
  await input.fill(valid);
  await act("Save next cycle");
  await at("assigned");
  await phone().getByText(valid, { exact: true }).waitFor();
  await page.getByLabel("collection layout", { exact: false }).selectOption({ label: "List" });
  await phone().getByText(`WO-412 · ${valid}`, { exact: true }).waitFor();
  await shot("played-cycle-boundary");
});

test("Back restores keyboard focus and queue scroll without committing assignment", async () => {
  await open();
  const openWork = phone().getByTestId("queue/collection/r1/action");
  await openWork.focus();
  const before = await page.evaluate(() => ({
    focus: document.activeElement?.closest("[data-testid]")?.getAttribute("data-testid"),
    scroll: Array.from(document.querySelectorAll<HTMLElement>("[data-flow-phone] *"))
      .filter((n) => /auto|scroll/.test(getComputedStyle(n).overflowY))
      .map((n) => n.scrollTop),
  }));
  await page.keyboard.press("Enter");
  await act("Sam Rivera");
  await phone().getByRole("button", { name: "Back", exact: true }).click();
  await at("queue");
  await phone().getByText("Unassigned", { exact: true }).waitFor();
  const after = await page.evaluate(() => ({
    focus: document.activeElement?.closest("[data-testid]")?.getAttribute("data-testid"),
    scroll: Array.from(document.querySelectorAll<HTMLElement>("[data-flow-phone] *"))
      .filter((n) => /auto|scroll/.test(getComputedStyle(n).overflowY))
      .map((n) => n.scrollTop),
  }));
  expect(after).toEqual(before);
  if (evidence) await writeFile(`${directory}back-return.json`, JSON.stringify({ before, after }, null, 2));
  await shot("played-back-unassigned");
});

test("renders every step, state and alternative at calm light 390", async () => {
  await open();
  const blueprint = flowBlueprints.get("assign_work_order")!;
  const screens = [
    ...Object.entries(blueprint.steps),
    ...Object.entries(blueprint.states).map(([id, screen]) => [`state_${id}`, screen] as const),
  ];
  for (const [id, screen] of screens) {
    await page.getByLabel("Inspect a screen").selectOption(id);
    await at(id);
    expect(await phone().evaluate((node) => node.getBoundingClientRect().width)).toBe(390);
    await shot(id);
    if (evidence) {
      await phone().evaluate((root) => {
        for (const node of Array.from(root.querySelectorAll<HTMLElement>("*")))
          if (/auto|scroll/.test(getComputedStyle(node).overflowY)) node.scrollTop = node.scrollHeight;
      });
      await shot(`${id}-bottom`);
      await phone().evaluate((root) => {
        for (const node of Array.from(root.querySelectorAll<HTMLElement>("*")))
          if (/auto|scroll/.test(getComputedStyle(node).overflowY)) node.scrollTop = 0;
      });
    }
    for (const slot of flowSlots) {
      const alternatives = screen.slots[slot] ?? [];
      if (alternatives.length < 2) continue;
      for (const { component } of alternatives.slice(1)) {
        await page.getByLabel(`${slot} layout`, { exact: false }).selectOption({ label: component });
        await shot(`${id}-${slot}-${component}`);
      }
    }
  }
});

test.each(["no-preference", "reduce"] as const)(
  "captures acknowledgement and closeout motion with %s",
  async (reducedMotion) => {
    await page.emulateMedia({ reducedMotion });
    await open();
    await act("Open work order");
    await act("Assign & dispatch");
    await shot(`${reducedMotion}-dispatch-waiting`);
    await act("Switch to technician sample");
    await act("Open work order");
    const marks: { transition: string; frame: string; elapsed: number }[] = [];
    const firstFrames: unknown[] = [];
    async function transition(action: string, target: string) {
      await shot(`${reducedMotion}-${target}-before`);
      await page.evaluate((target) => {
        const state = window as unknown as { flowFirstFrame?: unknown };
        state.flowFirstFrame = undefined;
        document.addEventListener(
          "click",
          () => {
            const started = performance.now();
            const observer = new MutationObserver(() => {
              const root = document.querySelector(`[data-flow-phone="${target}"]`);
              if (!root) return;
              observer.disconnect();
              requestAnimationFrame(() => {
                state.flowFirstFrame = {
                  target,
                  elapsed: performance.now() - started,
                  text: root.textContent,
                  width: root.getBoundingClientRect().width,
                  opacity: getComputedStyle(root).opacity,
                };
              });
            });
            observer.observe(document.body, { childList: true, subtree: true, attributes: true });
          },
          { once: true, capture: true },
        );
      }, target);
      const started = Date.now();
      await act(action);
      await at(target);
      await page.waitForFunction(() =>
        Boolean((window as unknown as { flowFirstFrame?: unknown }).flowFirstFrame),
      );
      firstFrames.push(
        await page.evaluate(() => (window as unknown as { flowFirstFrame?: unknown }).flowFirstFrame),
      );
      for (const frame of ["first", "middle", "settled"]) {
        await shot(`${reducedMotion}-${target}-${frame}`);
        marks.push({ transition: target, frame, elapsed: Date.now() - started });
        // Sample actual animation intervals, not a readiness wait.
        await page.waitForTimeout(120);
      }
    }
    await transition("Accept dispatch", "accepted");
    await act("Start work");
    await transition("Complete work", "completed");
    await start("structured_execution");
    await act("Required checks");
    async function local(trigger: () => Promise<void>, target: string) {
      await shot(`${reducedMotion}-${target}-before`);
      const started = Date.now();
      await trigger();
      for (const frame of ["first", "middle", "settled"]) {
        await shot(`${reducedMotion}-${target}-${frame}`);
        marks.push({ transition: target, frame, elapsed: Date.now() - started });
        await page.waitForTimeout(120);
      }
    }
    await local(() => phone().getByRole("checkbox").first().click(), "check");
    await local(() => phone().getByRole("checkbox").first().click(), "uncheck");
    for (const checkbox of await phone().getByRole("checkbox").all()) await checkbox.click();
    await act("Log work");
    await local(() => act("Start"), "timer-start");
    await local(() => act("Stop"), "timer-stop");
    if (evidence) {
      await writeFile(`${directory}${reducedMotion}-marks.json`, JSON.stringify(marks, null, 2));
      await writeFile(`${directory}${reducedMotion}-first-render.json`, JSON.stringify(firstFrames, null, 2));
    }
  },
);
