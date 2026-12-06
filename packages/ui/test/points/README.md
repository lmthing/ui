# test/points

Extension point contracts (trial parts T6, T6b). `contract.tsx` is the contract run against any extension: the
point's samples parse, draw in calm light and dark inside the point's host scope (`renderInstance` with `draw`,
the host props from the point's `host`), and make pressable exactly the declared events whose condition each
sample meets. `points.test.tsx` runs it over every extension in `src/trial` (a trial branch's new file is picked
up), runs the purity check on each, proves the arrows pager draws byte for byte as `paging: arrows`, that every
component with points draws as before with no extension (and never asks a point outside the styles it applies
in), that each component asks each of its points, and that hostile extensions are refused.
