# Find and Filter (find_and_filter)

Job: Help a user locate specific items or explore a large collection by combining free-text search, facets, sorting, and layout switching without losing context. Roles: Seeker (end user browsing, searching, and narrowing a catalog, library, or workspace), Curator (optional workspace member saving and sharing filtered views for a team).

## References

| App | Platform | Source URL | What we looked at |
| :--- | :--- | :--- | :--- |
| Airbnb | Web, iOS, Android | https://www.airbnb.com/help | Progressive search (where/when/who), category strip, filter sheet with price range and amenities, flexible dates, and map/list toggle. |
| Spotify | iOS, Android, Desktop, Web | https://support.spotify.com | Unified search tab with browse-category grid, recent searches, federated top-result + categorized lists, and library filter/sort chips. |
| Linear | Web, Desktop, iOS | https://linear.app/docs/filters | Fast keyword/semantic search, structured property/operator filters with AND/OR logic, display/group/sort options, URL-synced filter state, and saved custom views. |
| Notion | Web, Desktop, iOS, Android | https://www.notion.com/help/views-filters-and-sorts | Database search, multi-condition filter builder with AND/OR groups, multi-level sorts, layout switching (table/board/list/gallery/calendar), and shared saved views. |
| Apple HIG (iOS Search) | iOS, iPadOS, macOS | https://developer.apple.com/design/human-interface-guidelines/searching | Search fields with descriptive placeholders, live-as-you-type filtering, recent/predictive suggestions, scope bars, and removable search tokens. |
| Material Design 3 | Android, Web | https://m3.material.io/components/search/guidelines | Persistent search bar expanding into a full search view, predictive suggestion list, and horizontal filter/suggestion chip sets. |
| Airbnb (App Store) | iOS | https://apps.apple.com/app/airbnb/id401696277 | Shipped iOS search and filter screens: natural-language search entry, 80+ categorized filters, contextual recommended chips, and live map pin/price-bubble synchronization. |
| Spotify (App Store) | iOS | https://apps.apple.com/app/spotify-music-and-podcasts/id324684580 | Shipped iOS discovery and search screens: visual genre/mood browse grids, instant type-ahead, horizontal media-type filter pills, and local library filtering. |
| Linear Mobile (App Store) | iOS | https://apps.apple.com/app/linear-mobile/id1549419808 | Shipped iOS issue search and triage screens: universal quick search, attribute filter pills (assignee, priority, status, labels), and quick preset toggles. |
| Notion (App Store) | iOS | https://apps.apple.com/app/notion-notes-tasks-ai/id1232780281 | Shipped iOS workspace and database search screens: full-workspace query entry, AI-assisted search, and mobile database filter/sort drawers. |
| Refero (Searching & Filter patterns) | Web / iOS | https://refero.design | Curated Searching and Filter & Sorting UX pattern collections across Airbnb, Spotify, Linear, and Notion covering faceted sidebars, filter sheets, and map/list toggles. |
| 60fps.design | iOS / Web | https://60fps.design | Real-world iOS search and filter micro-interactions: spring-damped morphing search bars, pill/chip selection reflow, rubber-banding filter sheets with blur, and staggered list reloads. |
| Godly | Web | https://godly.website | Production web interaction benchmarks (including Linear and Notion) demonstrating instant command-bar filtering and smooth layout transitions. |

## Common flow

### Seeker
1. **Enter discovery / pre-search**: Land on a browseable collection or dedicated search surface before typing. Top to bottom: persistent search bar with domain-specific placeholder, quick scope or category strip, and either recent searches, curated browse categories, or the default unfiltered collection. Primary action: tap the search bar to type, or tap a category/facet to browse immediately. Next: opens active search suggestions or filters the collection in place.
2. **Query and refine**: Type keywords (with live suggestions/autocomplete) and narrow results with quick filter chips, a scope bar, or a full filter sheet/builder. Top to bottom: active search input with clear/cancel controls, horizontal active-filter/scope strip (plus "Filters" count badge and sort control), and live-updating result count. Primary action: submit query or apply selected filters ("Show 42 results"). Next: updates the results surface in place while preserving query and facet state.
3. **Compare and switch views**: Scan matching results, reorder by relevance/price/recency, or switch between list, grid, and map/board layouts. Top to bottom: compact sticky query + filter summary bar, sort and view-mode toggle, and the result collection (highlighting a top match or grouped sections when federated). Primary action: open a matching item (or toggle Map/List to inspect spatially). Next: opens the item detail screen, returning cleanly to the exact scroll position, map bounds, and active filters on back.

### Curator (optional, workspace apps)
1. **Save and share a filtered view**: After combining filters, grouping, and sort order on a collection, save the configuration as a reusable preset. Top to bottom: active filter bar with "Save view" affordance, sheet/dialog for view name and visibility (personal vs. team), and the live preview underneath. Primary action: "Save view". Next: pins the named view tab alongside existing views so teammates open directly to the pre-filtered slice.

## States

- **Empty**
  - *Pre-search (no history yet)*: Show browse categories, popular tags, or starter views instead of a blank screen so the user can explore without typing (Spotify browse grid, Airbnb category strip).
  - *Zero matching results*: Clearly state that nothing matches the current query + active filters, surface the active filters as removable chips, and provide a single prominent "Clear all filters" or "Broaden search" action (Airbnb flexible dates suggestion, Linear, Notion).
- **Waiting**
  - *Typing / fetching results*: Keep the search input responsive and unfiltered stale results dimmed (or show subtle row/card placeholders) rather than blocking typing; update result counts inside the filter sheet button as facets change (Airbnb, Linear, Material 3).
  - *Map pan refresh*: On spatial search, show a non-blocking progress indicator or "Search this area" pill rather than wiping visible pins mid-pan (Airbnb).
- **Error**
  - *Network or query failure*: Show an inline banner above the results area explaining that results could not be refreshed, keep the user's typed query and selected filters intact, and offer a one-tap "Retry" (Spotify, Airbnb).
  - *Invalid filter expression*: In advanced builders, flag the incomplete rule inline (e.g., missing value) without discarding other valid filters (Linear, Notion).
- **Refusal**
  - *Unsupported scope or syntax*: If a user searches inside a scoped library where an entity type isn't indexed (e.g., searching individual songs in Spotify's top-level library bar) or lacks permission to save a team-wide view (Notion), explain the boundary clearly and point to the right surface ("Search in Liked Songs" or "Save as personal view").
- **Success**
  - *Matches found*: Display exact or rounded match count, surface the strongest match first (Spotify "Top result", Apple HIG), highlight active filter count on the filter trigger, and let the user inspect items or save the view without losing state on back navigation.

## Where apps differ and why

- **Filter complexity model**:
  - A: Flat single-tap filter chips and scope bars (Spotify, Apple HIG scope bar, Material 3 filter chips), fits when 3–6 mutually orthogonal categories cover 90% of queries on mobile;
  - B: Modal filter sheet with grouped facets and live result-count preview (Airbnb), fits consumer marketplaces with 10+ attributes (price, rooms, amenities) that would clutter the main viewport;
  - C: Structured `property + operator + value` builder with `AND`/`OR` logic (Linear, Notion), fits power-user workspaces where users slice structured records arbitrarily.
  - Marked: **OPTION** (changes the filtering interaction model and data contract).
- **Search entry presentation**:
  - A: Dedicated search tab opening to recent searches + visual browse-category grid (Spotify, Apple App Store), fits entertainment and discovery apps where browsing is as common as known-item lookup;
  - B: Persistent compact search pill or inline toolbar above the active list/map (Airbnb, Linear, Notion, Material 3), fits task-driven or spatial apps where users refine what is already on screen.
  - Marked: **SLOT** (`header` / `context` on the Pre-search & Query screens).
- **Result layout and spatial context**:
  - A: Federated sections with a prominent "Top result" hero card followed by categorized rows (Spotify, Apple HIG), fits multi-entity search across heterogeneous types;
  - B: Linked map and list/card view with a floating toggle or split pane (Airbnb), fits location-dependent catalogs;
  - C: Switchable structured views — list, grid/gallery, board, calendar (Notion, Linear), fits operational collections viewed from different workflow angles.
  - Marked: **SLOT** (`collection` and `highlight` on the Results screen).
- **Query persistence & sharing**:
  - A: Ephemeral session filters that reset on new search (Spotify, Airbnb mobile), fits one-off consumer lookups;
  - B: URL-synced filters and named saved views shared with a team (Linear, Notion), fits recurring operational triage and reporting.
  - Marked: **OPTION** (adds the Curator save/share workflow).

## Slot alternatives (mapped to our catalog)

### Screen 1: Seeker — Pre-search / Browse entry
- `header`:
  - `Header` (`emphasis=normal`, `detail=brief`) — screen title ("Search", "Explore", "All issues") above the search bar (Spotify, Linear).
- `context`:
  - `Search` (`emphasis=hero`, `detail=full`) — prominent search field with descriptive or natural-language placeholder (Spotify, Airbnb iOS, Apple HIG, Material 3).
  - `Chips` (`arrange=strip`, `overflow=peek`, `lead=icon`) — horizontal category, intent, or contextual recommended filter strip directly under search (Airbnb iOS categories & recommended filters, Material 3 suggestion chips).
- `collection`:
  - `Card` (`arrange=grid`, `media=cover`, `aspect=wide`, `detail=brief`) — high-contrast browse-category tiles for exploratory intent (Spotify).
  - `List` (`arrange=rows`, `lead=icon`, `trail=none`, `detail=brief`, `group=sections`) — recent searches and suggested completions (Spotify, Apple HIG, Material 3).
  - `Segmented` (`emphasis=quiet`) — switch between saved/preset views before searching (Notion, Linear).

### Screen 2: Seeker — Query & filter refinement
- `header`:
  - `Search` (`emphasis=normal`, `detail=full`) — sticky search input with live query text and clear control (Apple HIG, Material 3, Spotify).
- `context`:
  - `FilterBar` (`detail=full`) — search + 1 to 4 named field pickers, current sort label, active filter count, and clear-all action (Linear basic filters, Notion quick filters, Airbnb compact bar).
  - `Chips` (`arrange=strip`, `overflow=peek`, `lead=check`) — single-tap facet chips for entity types or moods (Spotify `Artists / Songs / Playlists`, Material 3 filter chips).
  - `Segmented` (`emphasis=normal`) — mutually exclusive scope bar below search (Apple HIG scope bar, Airbnb `Dates / Flexible`).
  - `MISSING:FilterBuilder` — structured multi-condition filter composer (`{ rules: [{ field, operator, value }], combinator: 'and' | 'or', availableFields }`) for adding, editing, and grouping `property + operator + value` rules with `AND`/`OR` logic and individually removable condition pills; fits workspace apps where fixed single-value pickers are insufficient (Linear, Notion).
- `summary`:
  - `Sheet` (`detail=full`) — modal filter drawer grouping deeper multi-tier facets (type of place, price range, rooms/beds, amenities, standout stays) with a live-count primary button synced to map pins and price bubbles (Airbnb iOS, Refero Filter & Sorting patterns).
  - `Banner` (`tone=neutral`, `emphasis=quiet`, `detail=brief`) — active result count or "Showing results near …" context strip (Airbnb, Linear).
- `actions`:
  - `Actions` (`emphasis=normal`) — paired "Clear all" and "Show results" controls inside a filter sheet, or "Save view" in workspace tools (Airbnb, Linear, Notion).

### Screen 3: Seeker — Results & view switching
- `header`:
  - `Header` (`emphasis=normal`, `detail=brief`) — compact query summary + back/edit trigger (Airbnb mobile pill header, Linear view header).
- `highlight`:
  - `Card` (`emphasis=hero`, `media=thumb`, `detail=full`) — federated "Top result" spotlight above categorized sections (Spotify, Apple HIG).
- `context`:
  - `Segmented` (`emphasis=quiet`) — layout switcher between List, Grid, or Map (Airbnb, Notion, Linear).
  - `Chips` (`arrange=strip`, `overflow=peek`, `lead=check`) — quick preset view toggles (e.g., "Assigned to me", "Due this week") pinned above results to avoid reopening the full filter builder on mobile (Linear Mobile).
- `collection`:
  - `List` (`arrange=rows`, `lead=thumb`, `trail=chevron`, `detail=full`, `group=sections`) — standard scannable result rows or federated type sections (Spotify, Apple HIG, Notion list view).
  - `WorkQueueRow` (`arrange=rows`, `lead=icon`, `trail=badge`, `detail=brief`, `group=sections`) — dense operational rows grouped by status, priority, or assignee (Linear).
  - `MapList` (`detail=full`) — linked map pins and matching result rows with map/list toggle or split view (Airbnb).
  - `ProductGrid` (`arrange=grid`, `media=cover`, `aspect=square`, `detail=full`) — visual catalog grid when imagery and price drive comparison (commerce/marketplace search).
  - `Card` (`arrange=grid`, `media=cover`, `aspect=wide`, `detail=full`) — rich visual cards for stays, galleries, or media collections (Airbnb list view, Notion gallery view).
- `actions`:
  - `Button` (`emphasis=normal`) — floating map/list toggle ("Show map" / "Show list") or "Save view" button (Airbnb, Linear, Notion).

### Screen 4: Curator — Save filtered view (optional)
- `header`:
  - `Header` (`emphasis=normal`, `detail=brief`) — sheet title ("Save view").
- `facts`:
  - `Field` (`labels=all`, `detail=full`) — view name and optional description (Linear, Notion).
  - `Choice` (`arrange=rows`, `detail=brief`) — visibility scope ("Just for me" vs. "Shared with team") (Linear, Notion).
- `summary`:
  - `KeyValue` (`labels=key`, `detail=brief`) — read-only summary of the active filters, sort, and layout being saved (Linear, Notion).
- `actions`:
  - `Actions` (`emphasis=hero`) — "Cancel" and "Save view" (Linear, Notion).

## Motion

- **Hand-off (search bar focus -> search view; filter sheet open/apply; map <-> list toggle)**:
  - What apps do: Tapping the search bar morphs it from a compact pill/icon into a full-width active search field on a smooth spring-damped curve (`60fps.design`, Material 3, Apple HIG); opening a filter drawer presents a rubber-banding bottom sheet with smooth backdrop blur (`60fps.design`, Airbnb); applying filters slides the sheet down while the live result count updates and matching rows fade/translate in with a subtle staggered reload (`60fps.design`, Linear, `godly.website` web benchmarks); toggling Map/List cross-fades or slides the sheet while preserving the focused item (Airbnb).
  - Existing signature: `record_arrive` when newly matched results populate or refresh after a query/filter change; `count_up` when the live result-count badge updates as facets are toggled in a filter sheet.
- **Confirm (filter applied / view saved)**:
  - What apps do: Toggling a filter chip morphs its fill color, applies a subtle scale pulse, and smoothly reflows neighboring pills out of the way (`60fps.design`, Material 3); saving a custom view shows a brief confirmation toast and pins the tab (Linear, Notion).
  - Existing signature: `check_burst` on saving a custom view.
- **Refusal (zero results / invalid filter / out-of-scope search)**:
  - What apps do: Calm inline transition to the empty-results state with removable filter chips; no shake or heavy animation (Airbnb, Spotify, Linear).
  - Existing signature: `none`.

## Copy patterns

- **Titles**:
  - Pre-search: "Search", "Explore", "Browse all", "All items"
  - Search placeholders: "Search artists, songs, or podcasts", "Where to?", "Filter by title, ID, or keyword"
  - Filter sheet / builder: "Filters", "Add filter", "Display options"
  - Saved view: "Save custom view"
- **Primary action labels**:
  - "Show 42 results", "Apply filters", "Clear all", "Show map", "Show list", "Save view", "Reset filters"
- **Empty lines**:
  - Pre-search: "Recent searches appear here. Pick a category below to start exploring."
  - Zero results: "No exact matches for these filters. Try removing a filter or broadening your search."
- **Waiting lines**:
  - "Updating results…", "Searching this area…"

## Edge cases

- **Zero-results dead end from over-filtering**: Combining 4+ restrictive facets often yields 0 matches; good apps show the live match count *before* closing the filter sheet (Airbnb) or highlight which individual filter to drop (Linear, Notion) and suggest nearby/flexible alternatives (Airbnb flexible dates).
- **Back-navigation context loss**: Opening an item from deep in a filtered list or zoomed map and pressing Back must restore the exact query, active filters, sort order, scroll offset, and map viewport (Airbnb, Linear).
- **Typo tolerance and semantic mismatch**: Users type partial names, IDs, or synonyms; strong search combines prefix/exact matching (e.g., `LIN-123` in Linear) with fuzzy or semantic fallback rather than returning empty on a single typo (Linear, Spotify).
- **Stale or privacy-sensitive recent searches**: Users need a one-tap way to remove individual recent search items or clear all history (Spotify, Apple HIG).
- **Conflicting filters and view mutations**: In shared workspaces, editing filters on a team's saved view can accidentally overwrite it for everyone; apps distinguish temporary local filtering from explicitly saving changes for the whole team (Notion, Linear).
- **Mobile horizontal chip overflow and accidental map gestures**: Long rows of filter chips can hide active filters off-screen (solution: float active chips to the leading edge and show an active count badge), and swiping a photo carousel inside a result card must not accidentally pan an underlying map or trigger back-swipe (Airbnb, Spotify).

[Played gallery flow at 390 px](../evidence/find_and_filter-390.png) (calm light, simulated records).
