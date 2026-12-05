# walk

The AST walk behind `checkPart`: one visitor per kind of syntax, each failing anything it does not know.
- `context.ts`: rule ids, findings and the per-part context; `scope.ts`: binds the file alone.
- `statements.ts`, `expressions.ts`, `calls.ts`, `jsx.ts`: the allowlisted syntax.
- `references.ts`: names, members and computed keys; `imports.ts`: modules and imported names.
- `sinks.ts`: photo, link and word attributes, and event handlers; `meta.ts`: the `meta` export.
