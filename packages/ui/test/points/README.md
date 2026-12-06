# test/points

Extension point contracts (trial parts T6). `contract.tsx` is the contract run against any extension: the point's
samples parse, draw in calm light and dark inside the point's host scope (`renderInstance` with `draw`), and make
pressable exactly the declared events whose condition each sample meets. `points.test.tsx` runs it over every
extension in `src/trial` (a trial branch's new file is picked up), runs the purity check on each, proves the arrows
pager draws byte for byte as `paging: arrows`, that `List` with no extension draws as before, and that hostile
extensions are refused.
