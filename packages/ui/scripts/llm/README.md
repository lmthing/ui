# llm

Live model probes, recording replay, composition and merge evidence.
`casts/` holds the existing probe fixtures; `llm.config.ts` owns model routing and `probeClock`, the date
every probe sees (`probe-clock.ts` pins it in `llm:check` and the probe replay tests).
Use `index.ts` for shared transport, models, recordings and casts.
