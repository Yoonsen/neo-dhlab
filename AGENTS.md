# AGENTS.md — Operational Guide & Self-Notes for AI Agents

This file is the primary handoff and context anchor for any AI agent (after `/compact`, in a new conversation, or when switching down the Gemini model hierarchy such as Gemini Flash) working on **Neo-DHLAB** (`/Users/larsj/Github/neo-dhlab`).

---

## 1. Communication, Build & Deployment Rules

1. **Language:** Always communicate with the user (Lars) in **Norwegian (Bokmål)**. Keep TypeScript/React code, identifiers, and commit messages in **English**.
2. **Build Verification:** Always run `npm run build` (`tsc -b && vite build`) before committing to ensure zero TypeScript or bundler errors.
3. **Git & GitHub Pages Deployment:**
   - Remote: `git@github.com:Yoonsen/neo-dhlab.git` (branch `main`).
   - Deployed automatically via [.github/workflows/deploy.yml](file:///Users/larsj/Github/neo-dhlab/.github/workflows/deploy.yml) to **`https://yoonsen.github.io/neo-dhlab/`** (`base: '/neo-dhlab/'` in [vite.config.ts](file:///Users/larsj/Github/neo-dhlab/vite.config.ts)).
   - Do **not** merge the `build` and `deploy` jobs in `deploy.yml` or downgrade `actions/upload-pages-artifact@v4` — `@v4` requires `deploy` to run as a separate job with `needs: build`.
4. **Sandbox & SSH/Git Network Rules:**
   - Always try commands in Standard Sandbox Mode (`BypassSandbox: false`) first.
   - Note that `curl https://api.nb.no/dhlab/imag/ft_bok/...` works **inside** the standard sandbox (`BypassSandbox: false`)!
   - `git push origin main` and `ssh dhlab1 "..."` require network/SSH access outside the sandbox and will fail with `-65563` in Standard Sandbox Mode; retry only that specific command with `BypassSandbox: true` and an identical `toolSummary`.

---

## 2. Backend Server & Specification Docs (`dhlab1`)

The backend (`ft_bok` Roaring arena engine, 713,913 books, 38.5B tokens across 103 shards, years **1473–2026**) is developed in parallel by Lars and Claude on `dhlab1`.

- **Public Production API Base URL:** `https://api.nb.no/dhlab/imag/ft_bok`
- **Coordination & Spec Directory on `dhlab1`:** `/mnt/disk4/repo_split_20261106/`
  - When Lars says *"se i repo_split"* or *"payload er oppdatert"*, inspect the latest markdown files on `dhlab1`:
    ```sh
    ssh dhlab1 "cd /mnt/disk4/repo_split_20261106 && ls -lt *.md"
    ```
  - Key specification files in `/mnt/disk4/repo_split_20261106/`:
    - `HANDOFF_TIL_CLAUDE_DHLAB1.md` — Chronological log of all backend commits, Docker image tags, benchmarks, and open design questions.
    - `PAYLOADS_COLLOCATIONS.md` & `COLLOCATIONS_DIST_PROPOSAL.md` — Spec for `POST /collocations_dist`.
    - `PAYLOADS_DISPERSION_METADATA.md` — Spec for `POST /dispersion` and `POST /metadata`.
    - `MELDING_APP_KONKORDANS_20261120.md` — Spec for `POST /concordance_public` (multi-group `marks`, `anchor`, OR-groups, wildcards).
    - `PUBLIC_API_8096.md` — General public API contract and copyright/text-access limits.

---

## 3. Backend API Endpoints & Contracts

All `POST` endpoints take `Content-Type: application/json` and accept an optional `"corpusToken": "<base64>"`. Plain id lists differ per endpoint, and wrong field names are ignored silently (the search then runs on the whole collection): `/near_query` and `/concordance_public` need `"useFilter": true, "filterIds": [int, ...]` and ignore `dhlabids`; `/collocations_dist`, `/dispersion`, `/metadata` and `/corpus` take `"dhlabids"`. Prefer `corpusToken` (16× smaller than an id list for 187k books, and faster).

| Endpoint | Purpose & Key Payload Fields | Key Response Fields & Gotchas |
| :--- | :--- | :--- |
| `GET /health` | Health check & warm shard probe | `{"status": "ok", ...}` |
| `POST /corpus` | Build a Roaring `corpusToken` from metadata query (`query: {and: [...]}` with `k: "year" \| "lang_doc" \| "literaryform" \| "authors" \| "subjects" \| "ddc"`), `dhlabids`, or `urns` | `{"corpusToken": "...", "size": 22946}`. Note: Dewey (`ddc`) supports `v` (exact) or `prefix` (e.g. `"641.5"`). |
| `POST /corpus/facets` | Autocomplete metadata facets (`k: "authors" \| "subjects" \| "ddc"`, `prefix`, `limit`) | `{"values": [{"value": "...", "docs": 123}, ...]}` |
| `POST /metadata` | Fetch bibliographic metadata for up to **1,000** books (`dhlabids` or `corpusToken`, `fields: ["urn", "title", "authors", "year"]`) | **Hard limit: 1,000 books.** In `corpus_meta_v2.db`, some author names have a space before the comma (`"Fosse , Jon"` vs `"Fosse, Jon"`). Use `or: [{k: "authors", prefix: "Name ,"}, {k: "authors", prefix: "Name,"}]` when resolving an author to stay under 1,000 books, and normalize display with `normalizeAuthorName()`. |
| `POST /near_query` | Exact corpus counts (`mode` omitted) or yearly time series (`mode: "year-count"`, `startYear: 1450`, `endYear: 2026`). Supports `terms` or `termGroups`, `matchMode: "near" \| "sequence"`, `window: 1..50`, `symmetric: bool`, `returnCorpus: true`. | Count: `{"total": ..., "docs": ..., "countMode": "tf" \| "pairs" \| "spans" \| "anchor" \| "sequence", "corpusToken"?: "..."}`. Year-count: `{"rows": [{"year": 1473, "total": ..., "docs": ..., "books": ..., "tokens": ..., "perMillion": ...}, ...]}`. |
| `POST /concordance_public` | KWIC concordance (`terms` or `termGroups`, `matchMode`, `window: 1..24`, `symmetric`, `before`, `after`, `limit: 1..2000`, at most one line per book, fixed order, no offset). Total snippet budget `before + hit + after <= 25`. | `{"rows": [{"dhlabid", "left", "hit", "right", "marks": [[tokenIdx, groupIdx], ...], "anchor": tokenIdx}], "lines", "books"}`. |
| `POST /collocations_dist` | Collocations with distance & association (`terms` or `termGroups`, `matchMode`, `window`, `symmetric`, `before: 0..50`, `after: 0..50`, `fold: bool`, `sampleSize: 1..50000`, `perBook: 1..50`, `minCount: 2`, `expected: bool`, `sides: bool`, `limit`). | `{"rows": [{"word", "counts", "dist", "bdist", "sd", "z", "expected"?, "ratio"?, "pmi"?, "ps"?, "wps"?, "left"?, "right"?, "skew"?}], "hits", "books", "mu0", "var0"}`. **Gotcha:** Server enforces `distanceMinCount = 5` (for text-reconstruction privacy). Rows with `counts` = 2, 3, or 4 have `dist: null, sd: null, z: null`, even though `ps` and `ratio` are populated. Always sort null distances to the bottom. |
| `POST /dispersion` | Narrative arcs (with a nod to Vonnegut's "shapes of stories") across 1–10 books (`dhlabids: [..max 10..]`, `terms` or `termGroups` (max 10), and either `bins: 10..500` or `window: >=100`). | `{"labels": [...], "window": null \| int, "bins": int \| null, "books": [{"dhlabid", "tokens", "counts": [[...per bin...], ...]}]}`. |

---

## 4. Key Architectural & UI Invariants

1. **No Hardcoded 1800 Lower Year Limit:**
   - The backend has books back to **1473**. Keep `yearFrom` / `yearTo` empty by default in `CorpusBuilder.tsx` (meaning all years), and fetch `startYear: 1450` to `endYear: 2026` in `App.tsx` so `TrendChart.tsx` can filter/zoom any year range client-side in 0 ms.
2. **UI Layout & Ergonomics:**
   - **Six views, one order:** `∑ Telling`, `📈 Trender`, `≡ Konkordans`, `◎ Kollokasjoner`, `〰 Narrative buer`, `▤ Dokumenter` (counts and trends together, then the text-near tools), as `tabs` in `App.tsx`; the view tile's menu lists them in this order. New tools (DTM, doc2vec) are added to `tabs`.
   - **One key in `TrendChart.tsx`:** the chart (`<figure className="chart-figure">`) has a single key row above it (`.chart-compact-key`): click toggles a line, the numbers (hits, documents, hits per document, time) show on hover/focus, or under each name when ⓘ is on (remembered as `neo-dhlab-trend-stats`). There are no summary cards under the chart any more, and in compare mode the shared corpus key is shown only for the count table.
   - **Tile mode is the only layout (`PillMode.tsx`, `data-pills="on"`):** the search field is a composer panel (start page in the middle under «Hvilke ord vil du se på?», then `position: sticky` right under the results: close under a short visualization, held at the bottom edge while long content scrolls past), the top bar always stays and is one slim line (logo, `ServerStatus` load button with its box of numbers, the language globe, a gear for the settings `ToolPill`); the search field holds only + (upload a corpus file, `corpusFromFile` in `corpusUpload.ts`, shared with CorpusBuilder), corpus, window, history and send, and corpus and window open from chips in the panel. Since 2026-12-12 it is the only layout (the «Fliser» switch and the `neo-dhlab-pill-mode` key are gone). The classic layout's code (rail, inline corpus card, `usePillMode`) has been removed; `data-pills="on"` stays on `.nb-page` only because the CSS is keyed on it. Panels are `role="region"` named by their view. Wrap new per-tab options in `<ToolPill id=…>`: in tile mode a panel pill has no button of its own; its content shows where it stands while the sliders button next to the view tile is pressed (`PanelOptionsContext`, remembered as `neo-dhlab-panel-options`), and the button is only shown for views that have such a pill. The options open as a `DialogPanel` (non-modal, title, × in the top right, Escape closes, focus moves in and returns to the button) portalled into `.panel-options-host` at the top of the results area, so they float over the results while those update. Every box that opens (corpus and window sheets, settings) uses `DialogPanel`; menus that close on a choice (view tile, history) do not need ×. Documents can show as a list (default) or a grid of covers (`neo-dhlab-docs-layout`): covers come from NB's IIIF image resolver, `{urn}_C1` for books and `{urn}-1_001_null` for newspapers, and the size must be written `0,300` (a standard `,300` returns the full image). A third layout, clusters (`bookClusters.ts`), groups the pool's documents (up to 1,000 with hits) by the expression's 300 strongest collocates: `/collocations_dist` with fold, ranked by G against the collection (`/counts` with `words`, dropping words in half the collection or more), then `/counts` with `by: "book"` and `words` on the pool's `corpusToken` (about 1 s for 1,000 × 300), then spherical k-means on tf-idf in the browser (seeded, best of 5, k 2–8 in `neo-dhlab-docs-clusters`; a new k reuses the matrix). Members are ranked by cosine similarity to the cluster's centre (typicality, shown on hover). Each cluster shows its distinctive words, its six most typical documents as covers (`fetchDocsInOrder`, one /metadata call for all clusters) and «Lag korpus av klyngen» (/corpus with `dhlabids`, sample documents only). The top N most frequent words as columns cluster by language and genre instead, so collocates are the columns. Documents can make a corpus: of all hits (`corpusFromHits` in `api.ts`, /near_query with `returnCorpus` and `maxCorpusDocs` 1,000,000) or of picked documents (picks persist across samples and searches until a corpus is made; /corpus with `dhlabids`); the new corpus goes through `handleCorpusUpdate`, so it is used at once and saved under My corpora; only a confirmation is shown (no warning: searching a corpus built on a word is not circular, Lars' decision). Inside the options dialog nothing is folded away: show extra options (such as the trend curve style) expanded rather than behind a «Flere valg» button. The top bar's settings use `scope="own"`.
   - **No rail:** there is no tab rail; the panel takes the full width and the view is changed from the tile at its top left (`ViewSwitcher.tsx`, a menu with the same icons, names and order as `tabs`). Each panel puts `<ViewTileSlot />` first in its own top row (count header, trend key, concordance/collocation toolbar, arc header, docs toolbar); a new panel must do the same, or App falls back to a `.panel-head` row of its own. Each element has a fixed place: the view tile top left with the options button beside it, the options under that row, the search panel under the results.
   - **Crisp White Text Inputs (`--surface`) on Tinted Toolbars (`--surface-subtle`):** Editable text inputs (`.omnibox-container`, `.field-stack input`, `.field-stack textarea`) must always have a pure white background (`var(--surface)`) inside subtly tinted containers (`.inline-search-bar`, `.corpus-modal`) so they never look like disabled boxes or buttons.
3. **Collocations Table Columns (`CollocationsView.tsx`):**
   - Do **not** display `bdist` in the UI table or Excel export (`bdist` is kept on the backend only for legacy compatibility).
   - Display and allow sorting by: **Antall (`counts`)**, **Andel**, **Avstand (`dist`)**, **Spredning (`sd`)**, **Nærhets-z (`z`)**, **Log-likelihood (`G`)**, **Ratio (`ratio`)** and **tf-idf**. Show `G = n·ln(n/e) − n + e` (`likelihoodG` in `api.ts`, only for `n > e`), never the server's Quasthoff `ps`, which goes negative for overrepresented words below e ≈ 2.7× expected (dhlab1, 2026-12-11). Do not send `expected: true` by default (Lars' decision: it takes 20–30 s over newspapers, since every collocate is looked up in every shard). With fold on, `G`, `ratio`, `pmi` and `tf-idf` are computed in the app against the whole collection (`addReferenceMeasures` in `api.ts`: one `/counts` call without a corpus, joined by index; words without a reference stay empty; idf from the collection, not from the sample). The server's `expected` stays as an opt-in checkbox with a warning; G is then computed in the app from `counts` and `expected`. With fold on and `sampleSize` ≤ 10,000 (`LOCAL_MAX_SAMPLE`), the app also sends `local: true`: the sampled documents themselves are the reference (`localG`, `localRatio`, `phi`, `booksExpected`; `localScore = localG / phi` is computed in the app). Shown as «Lokal G/φ», «Lokal ratio» and, in the single table, «Dok. (forv.)». The local measures and the collection measures answer different questions, so both are shown.
4. **Bilingual UI (`src/i18n.ts`):**
   - **Terminology:** the arc tab is «Narrative buer» / "Narrative arcs" everywhere (Lars' term for 8 years). Mention Vonnegut only as a reference, not as the name.
   - Every user-facing label in all 6 tabs and modals must use `t: UiStrings` from `src/i18n.ts` with complete `no` (Norsk) and `en` (English, e.g. `"Collocations"` and `"Narrative arcs"`) translations.
