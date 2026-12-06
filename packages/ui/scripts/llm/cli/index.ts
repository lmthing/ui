// Every probe prompt is built under the pinned probe clock, so the clock is set before the command loads.
import { pinProbeClock } from "../probe-clock";

pinProbeClock();
await import("./llm-check");
