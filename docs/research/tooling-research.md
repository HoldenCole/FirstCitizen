# Tooling Research: First Citizen

_Researched 2026-12-11. GitHub star counts and last-push dates come from the GitHub search API on that date. The repo already uses Vite 8, Preact 11, TypeScript 7, Vitest 5 and `vite-plugin-singlefile`. This report mostly confirms those choices and fills in what is still missing._

## 1. Build tooling and GitHub Pages deploy

| Tool | Stars | Last push | Notes |
|---|---|---|---|
| vitejs/vite | 84.6k | 2026-12-11 | Vite 8 went stable in March 2026. It now bundles with Rolldown (Rust) in place of esbuild+Rollup. 8.1 has shipped. |
| microsoft/TypeScript | 112k | 2026-12-11 | TS 7 is the native (Go) compiler, so typechecks are fast. |
| parcel-bundler/parcel | 44.0k | active | Zero-config, but its plugin ecosystem and Vitest integration are smaller. |
| evanw/esbuild | 40.3k | 2026-08 | Good as a raw bundler. It has no dev server, HMR or test integration. |

**Verdict: keep Vite + TypeScript.** Vitest shares the Vite config, Preact has an official preset, and the docs are the most widely known of any option, which also helps AI agents.

**GitHub Pages via Actions (current major versions):**
- `actions/configure-pages@v6` (v6.0.0, March 2026)
- `actions/upload-pages-artifact@v5` (v5.0.0, April 2026)
- `actions/deploy-pages@v5` (v5.0.1, September 2026)

Minimal workflow: on push to `main`, run checkout, setup-node (with `cache: npm`), `npm ci`, `npm run build`, then `upload-pages-artifact` (`path: dist`). A second `deploy` job uses `environment: github-pages` and `permissions: { pages: write, id-token: write }`, plus `concurrency: { group: pages, cancel-in-progress: false }`. In the repo settings, set Pages to "Source: GitHub Actions".

**Base path:** project pages are served at `https://<user>.github.io/<repo>/`. You can handle that two ways:
- **Relative base (the current setup).** `base: './'` works for both Pages and the single-file build, as long as you never use client-side history routing (`/senate`, `/forum`). Keep navigation as in-app state or hash routes.
- **Absolute base.** Use `base: process.env.GITHUB_ACTIONS ? '/FirstCitizen/' : '/'` if you later add history routing. You would then also need a `404.html` copy of `index.html` as an SPA fallback.

Reference static assets through `import` or `import.meta.env.BASE_URL`, never a leading `/`.

## 2. UI framework for a panel-heavy game

| Framework | Stars | Runtime (min+gz, approx.) | Fit |
|---|---|---|---|
| preactjs/preact | 39.0k | ~4-5 KB | React API and JSX. Huge ecosystem through `preact/compat`. Most LLM training data (React-style). |
| preactjs/signals | 4.5k | ~2 KB | Fine-grained reactivity for Preact. Good for live counters (denarii, influence). |
| sveltejs/svelte | 90.3k | small, compiled | Excellent developer experience. Svelte 5 "runes" are newer and less represented in agent training data. Needs its own `.svelte` toolchain. |
| solidjs/solid | 37.1k | ~7 KB | Fastest updates. JSX looks like React but behaves differently (components run once), which is a common source of agent bugs. |
| React | (repo not visible to the search API here, about 240k) | ~45 KB with react-dom | Overkill for the bundle. No benefit over Preact for this game. |
| Vanilla TS / lit (21.9k) | n/a | 0-5 KB | Gets painful with dozens of panels, lists and modals. |

**Verdict: Preact + TSX, optionally with `@preact/signals`.** A text and panel game is mostly lists, modals and tooltips, and Preact covers that in the smallest bundle with the most familiar idioms.

The key architecture rule: **keep the simulation in framework-free TypeScript** (`src/sim/`) as pure functions over a plain-data `GameState`, and have the UI only render it and dispatch actions. That keeps headless simulation and testing trivial, and lets you swap the UI layer later.

## 3. State management and saves

| Library | Stars | Last push | Use |
|---|---|---|---|
| immerjs/immer | 29.0k | 2026-12-10 | `produce(state, draft => …)` for readable immutable reducers. Optional, since well-structured reducers work without it. |
| pmndrs/zustand | 59.3k | 2026-12-07 | Small store with `persist` middleware. Works with Preact through compat. Only worth adding if the store outgrows a single `signal<GameState>`. |
| jakearchibald/idb-keyval | 3.3k | 2026-07 | Tiny promise key-value API over IndexedDB (Apache-2.0). Best for multiple save slots and larger saves. |
| jakearchibald/idb | 7.5k | 2026-10 | Full IndexedDB wrapper, if you need indexes. |
| dexie/Dexie.js | 14.7k | active | Heavier; unnecessary here. |
| pieroxy/lz-string | 4.4k | 2026-10 | `compressToUTF16` for localStorage, `compressToEncodedURIComponent` for share-codes and export strings. |
| 101arrowz/fflate | 3.1k | 2026-12 | Faster, better gzip/deflate if saves grow large. Pair with base64 for export. |
| colinhacks/zod | 44.7k | 2026-12 | Validate loaded saves and data files at the boundary. |

**Save design:**
- The save is `{ schemaVersion: number, seed, rngState, state }`.
- Keep an ordered `migrations: Record<number, (s) => s>` list and run every step from the stored version to the current one on load.
- Validate the result with zod.
- Write a test that loads fixture saves from each past version.
- Use localStorage for an autosave (about 5 MB limit, synchronous) and idb-keyval for slots.
- Offer "Export / Import save" as an lz-string text blob, because GitHub Pages users clear storage and switch devices.

## 4. Seeded RNG

| Library | Stars | Last push | Notes |
|---|---|---|---|
| davidbau/seedrandom | 2.1k | 2024-04 | Classic, but dormant. It has no license metadata on GitHub (the README says MIT) and it patches `Math` in its default mode. |
| dubzzz/pure-rand | 123 | 2026-12-10 | Low stars, but it is the RNG behind fast-check (millions of weekly downloads). Pure and immutable generators (xoroshiro128+, mersenne), with serializable state. |
| ckknight/random-js | 614 | 2024-04 | Dormant. |
| bryc/code (PRNGs.md) | 345 | 2026-01 | Public-domain snippets for sfc32, mulberry32 and xmur3. |

**Verdict:** either use **pure-rand**, or paste a roughly 15-line **sfc32 / mulberry32** from bryc into `src/sim/rng.ts`, with the state stored in the save. Either way, every sim function takes an `rng` argument, and nothing in `src/sim` may call `Math.random`. Enforce that with a lint rule. Determinism is what makes balance sims, replays and bug reports reproducible.

## 5. Narrative and event tooling

| Option | Stars | Notes |
|---|---|---|
| inkle/ink + y-lohse/inkjs | 5.1k / 682 | inkjs is active (2026-12). It can compile ink at runtime in the browser. Strong for branching dialogue and long prose scenes. Inky editor (2.8k). MIT. |
| YarnSpinnerTool/YarnSpinner | 2.9k | The official tool is C#/Unity. JS runtimes (bondage.js, yarn-bound, yarn-spinner-runner-ts) are community projects and partly stale. **Not recommended.** |
| klembot/twinejs | 3.0k | Twine is an authoring tool producing a whole HTML story. It is GPL-3.0, and its story formats don't embed cleanly in a sim. Use it for prototyping prose only. |

**Recommended approach: data-driven storylets in TypeScript, with ink kept optional.** Use the Fallen London / "quality-based narrative" pattern. Each event is a typed object such as:

```ts
{ id, weight, cooldown, tags, conditions: (s) => boolean,
  text: (s) => string, choices: [{ label, requires?, effects: Effect[] }] }
```

Write events as TS modules, so the compiler typechecks conditions and effects, or as YAML/JSON validated by zod. Each turn, the sim picks events with weighted seeded RNG over those whose conditions pass.

This approach:
- keeps all logic testable,
- lets the balance simulator "play" events headlessly,
- is very easy for AI agents to extend (one file per event family, with a typed schema).

If long branching dialogues appear later (trials, a Catilinarian conspiracy arc), add inkjs for those scenes only, and bridge ink variables to game state through external functions.

## 6. Names and procedural content

- **Roman names:** build your own data file of facts. Names themselves are not copyrightable. Sources:
  - Wikipedia's "Praenomen" (the ~18 common praenomina: Gaius, Lucius, Marcus, Publius, Quintus, Titus, Gnaeus, Sextus, Aulus, Decimus, Servius, Spurius, Tiberius, Manius…), "List of Roman gentes" and "Roman naming conventions" (text is CC BY-SA, so compile the lists, don't copy prose).
  - Pleiades for place names.
- **Generator:** structure it as praenomen + nomen (gens, inherited with plebeian or patrician status) + cognomen (inherited by branch, sometimes earned: Africanus, Cunctator). Women take the feminine nomen (Cornelia, Julia), with Maior/Minor/Tertia for sisters. Freedmen take the patron's praenomen and nomen plus their old name as cognomen. This becomes a family-tree system, not random strings, so generate dynasties.
- **Avoid fakerjs/faker for this.** It has no Latin naming model. A small weighted-table generator plus the seeded RNG is enough. For flavor text, use template grammars (a Tracery-style `#praenomen# of the #gens#`); a 50-line in-house expander is simpler than a dependency.

## 7. Map rendering (later)

| Option | Stars | Fit |
|---|---|---|
| Hand-made SVG in Preact | n/a | **Best first step.** Regions as `<path>`s, clickable, styleable with CSS, accessible, no dependency. |
| d3/d3-geo (+ topojson) | 1.1k (d3: 114k) | Project real GeoJSON (AWMC/Pleiades) into SVG paths. You can pre-bake the paths at build time, so there's no runtime cost. |
| Leaflet/Leaflet | 46.1k | `L.CRS.Simple` + `imageOverlay` for a custom painted map with pan/zoom and markers. BSD-2. |
| maplibre-gl-js / OpenLayers | 12.3k / 12.7k | Real-geography tile maps. Heavier than a game needs. |
| pixijs/pixijs | 49.1k | WebGL 2D. Only worth it for animated or large maps (armies moving, many sprites). |

**Open map data (licenses verified):**
- **AWMC geodata** (github.com/AWMC/geodata, 70 stars, last push 2024-04): GeoJSON coastlines, rivers, roads and Roman provinces. The README says **ODbL 1.0** (derived from the Barrington Atlas and OSM). ODbL requires attribution and share-alike on the *database*. A rendered map is a "produced work", so attribution in the credits is enough. Some older AWMC shapefiles were labelled CC BY-NC, so use the GitHub GeoJSON.
- **Pleiades** (pleiades.stoa.org): about 40k ancient places with coordinates. **CC BY 3.0.** JSON, CSV and GeoJSON downloads; release 4.1, May 2025.
- **Itiner-e** (itiner-e.org; Scientific Data 2025): high-resolution Roman roads (~299,000 km). **CC BY 4.0**; Zenodo DOI 10.5281/zenodo.17122148.
- **DARMC / "Mapping Past Societies"** (Harvard): I found no general license statement (and its data page returned 403). Treat it as citation-required and permission-unclear. **Avoid it unless you confirm terms.**

**Plan:** simplify AWMC provinces plus Pleiades cities into a small TopoJSON at build time (mapshaper CLI), render with d3-geo to SVG, and add an attribution line in the credits.

## 8. Testing and balance simulation

| Tool | Stars | Last push |
|---|---|---|
| vitest-dev/vitest | 17.7k | 2026-12-11 |
| microsoft/playwright | 102k | 2026-12-11 |

- **Vitest** for unit tests of `src/sim` (pure functions, seeded) and for save-migration fixtures.
- **Playwright** for a few smoke end-to-end tests. Run them against `vite preview` with the production base path: load the game, start a career, end a turn, save, reload. Run them in CI on Chromium only, to stay fast.
- **Balance simulation:**
  1. Write `npm run sim` as a plain Node/Vitest script, not a browser script.
  2. Define bot policies: random, greedy-influence, cautious, populist.
  3. Run N = 1,000–10,000 seeded careers, each driving the same `applyAction` / `endTurn` the UI uses.
  4. Emit aggregate stats as JSON/CSV: consulship rate, median death age, event frequency, bankruptcy rate, dominant strategies, and events that never fire.
  5. Use `node:worker_threads` (or Vitest's thread pool) for parallelism.
  6. Gate CI on loose bands (e.g. "greedy bot reaches consul in 5–40% of runs"), and print a diff table so balance regressions are visible in PRs.
- Optionally use **fast-check** (property-based testing; pure-rand's parent) to fuzz invariants such as "money never NaN" and "no event references a dead character".

## 9. Fonts, icons, art (open licenses)

- **Fonts (all SIL OFL 1.1, Google Fonts):**
  - **Cinzel**: Roman inscriptional capitals, for headings only, since it has no lowercase.
  - **Cormorant Garamond** or **EB Garamond** for body text.
  - **Marcellus** as an alternative display face.
  - Self-host them with `@fontsource/*` packages, so there are no runtime Google requests, fewer privacy concerns, and offline/single-file builds still work.
- **Icons:**
  - **game-icons.net** (game-icons/icons, 1.4k stars): 4,000+ SVGs including laurels, helmets, scrolls, coins and columns. **CC BY 3.0**, so credit each author (Lorc, Delapouite, …) in a CREDITS file and in-game. Import them as inline SVG so CSS can colour them.
  - **Lucide** (26.4k stars, ISC) for neutral UI chrome: close, settings, arrows.
- **Art:** Wikimedia Commons public-domain photos of Roman busts, coins (denarii) and frescoes. Check each file's license (many are PD or CC BY-SA). Use the Metropolitan Museum's and Getty's Open Access (CC0) collections for portraits and textures. Use CSS for marble/parchment (gradients, SVG `feTurbulence` noise) instead of image assets. Avoid AI-generated assets with unclear provenance if you want a clean license story.

## 10. Making the repo AI-agent friendly

| Tool | Stars | Notes |
|---|---|---|
| biomejs/biome | 26.4k | One fast Rust binary for lint + format. Minimal config. |
| eslint + typescript-eslint | 27.7k / 16.5k | Richest rules (e.g. `no-restricted-globals` for `Math.random` in sim, `no-restricted-imports` to keep `src/sim` UI-free). |
| prettier | 52.8k | Standard formatter if you use ESLint. |
| oxc-project/oxc (oxlint) | 23.9k | Very fast ESLint-compatible linter; maturing. |

**Recommendation:**
- Use **Biome** for format + lint. Its `noRestrictedGlobals` / `noRestrictedImports` rules cover the two architecture rules, all from a single `biome.json`.
- CI job (every PR): `npm ci && npm run typecheck && npx biome ci . && npm test && npm run sim -- --quick`, then build, then deploy on `main`.

**CLAUDE.md** should state:
- The architecture: `src/sim` (pure, deterministic, no DOM/Preact, RNG passed in), `src/ui` (Preact), `src/data` (events, names, as typed data).
- The commands to run before finishing: typecheck, lint, test, quick sim.
- "Never use `Math.random`/`Date.now` in sim".
- "Bump `schemaVersion` and add a migration plus a fixture when changing `GameState`".
- How to add an event (copy a template file).
- The base-path and asset rules.
- Historical-tone conventions (Latin terms glossed, no anachronisms).

Small, typed, one-concept-per-file modules and golden-seed snapshot tests give agents fast, unambiguous feedback.

## Recommended stack

- **Build:** Vite 8 + TypeScript 7 (strict), `base: './'` with no history routing, plus the existing single-file build for offline play.
- **Deploy:** GitHub Actions with `actions/configure-pages@v6`, `actions/upload-pages-artifact@v5` and `actions/deploy-pages@v5`.
- **UI:** Preact + TSX + `@preact/signals`. Plain CSS (or CSS modules) with custom properties for the Roman theme.
- **Sim core:** framework-free TS reducers over a plain-data `GameState`. Immer is optional.
- **RNG:** pure-rand, or an in-house sfc32, with seed and state stored in the save.
- **Saves:** localStorage autosave + idb-keyval slots, lz-string export strings, `schemaVersion` + migration chain, zod validation.
- **Narrative:** typed TS storylet/event modules with weighted, condition-gated selection. Add inkjs later only for long branching scenes.
- **Names:** an in-house gens-aware Roman naming and dynasty generator, built from compiled name lists.
- **Map (later):** SVG via d3-geo from pre-simplified AWMC (ODbL) + Pleiades (CC BY) + Itiner-e (CC BY 4.0) data. Leaflet `CRS.Simple` if you want a painted map; PixiJS only if it needs animation.
- **Testing:** Vitest (unit + migrations + headless bot simulations with stat bands in CI), Playwright smoke tests, optionally fast-check.
- **Quality:** Biome lint/format, `tsc --noEmit` in CI, and CLAUDE.md with architecture rules and commands.
- **Assets:** Cinzel + Cormorant/EB Garamond through Fontsource (OFL), game-icons.net (CC BY 3.0, credited), Lucide (ISC), CC0 museum images. Keep a CREDITS.md.

## Sources

- Vite 8 announcement: https://vite.dev/blog/announcing-vite8 · Vite 8.1: https://vite.dev/blog/announcing-vite8-1
- Action releases: https://github.com/actions/deploy-pages/releases · https://github.com/actions/upload-pages-artifact/releases · https://github.com/actions/configure-pages/releases
- AWMC geodata (ODbL): https://github.com/AWMC/geodata · https://awmc.unc.edu/gis-data/
- Pleiades downloads (CC BY 3.0): https://pleiades.stoa.org/downloads
- Itiner-e (CC BY 4.0): https://www.itiner-e.org/about · https://zenodo.org/records/17122148
- DARMC: https://darmc.harvard.edu/data-availability
- Yarn JS runtimes: https://npmjs.com/package/bondage · https://npmjs.com/package/yarn-bound
- game-icons.net: https://game-icons.net (CC BY 3.0)
