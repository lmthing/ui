## Purpose

Locate items or narrow a collection using search, facets, sorting, and layout views, with optional saved views.

## Pick

Use when the job lets someone search, filter, sort, or switch layouts across a collection of existing records to find or compare matches, optionally saving a filtered view.

## Avoid

Not creating or editing individual records, reserving a time (book_slot), requesting approval (request_approve), filing an issue (report_issue), tracking custody (borrow_return), scheduling reminders (recurring_reminders), or logging past events (log_entry).

## Writer

- Preserve active query, selected filters, sort order, and view mode across refinement, results, and Back navigation from an item detail; never silently clear filters on back.
- Lead pre-search with a domain-specific search placeholder plus starter categories or recent searches; use flat chips or a scope bar for a few facets, a filter bar or grouped facet panel for deeper narrowing, and note when structured AND/OR rule building is needed.
- Show exact settled match counts and spotlight a strong top match when searching across categories; pick scannable rows, operational queues, linked map-and-list, or visual catalog grids only when the underlying data supports them.
- Distinguish zero matching results (removable active filters + one Clear all filters exit), query/validation error (inline banner retaining query and valid filters + Retry), and scope or permission refusal (explain the boundary and name the allowed surface); keep local filtering separate from saving a shared team view.
