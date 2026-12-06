// Pins the process clock to `probeClock` for probe runs only: `new Date()` and `Date.now()` return that instant,
// dates built from explicit arguments are unchanged. The kit and the app never call this.
import { probeClock } from "./llm.config";

/** Replaces the global Date for this process; returns a function that restores the previous one. */
export function pinProbeClock(at: string = probeClock): () => void {
  const previous = globalThis.Date;
  const fixed = previous.parse(at);
  if (Number.isNaN(fixed)) throw new Error(`probeClock is not a date: ${at}`);
  function PinnedDate(...args: unknown[]): Date | string {
    // Date() called without `new` returns the current time as a string.
    if (!new.target) return new previous(fixed).toString();
    return Reflect.construct(previous, args.length ? args : [fixed], new.target) as Date;
  }
  Object.setPrototypeOf(PinnedDate, previous);
  PinnedDate.prototype = previous.prototype;
  PinnedDate.now = () => fixed;
  globalThis.Date = PinnedDate as unknown as DateConstructor;
  return () => {
    globalThis.Date = previous;
  };
}
