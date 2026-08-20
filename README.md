# BigO

A mobile-first puzzle game where you fill in the blanks of real Python code and get scored on the **time and space complexity** of your solution — not just whether it runs.

Correctness gates the score. Complexity determines it.

## How it works

1. Pick a level. You get a problem and a Python skeleton with empty slots.
2. Tap a slot, choose a code fragment from the bottom sheet, repeat until every slot is filled.
3. Hit **Run**. The engine:
   - Substitutes your choices into the skeleton
   - Runs correctness tests — fail here and you score zero, no matter how fast the code looks
   - Re-runs your solution at increasing input sizes (n = 50, 100, 200, 400, 800) against instrumented data structures that count every operation
   - Fits the operation counts to a growth curve (O(1), O(log n), O(n), O(n log n), O(n²), O(n³), O(2^n)) via least-squares
   - Compares the result to the level's par and awards 1–3 stars
4. The result screen shows the actual operation counts and the fitted curve — not just a grade. That table is the point of the game.
5. Below the growth chart, **Watch it run** replays the submission as actual memory: an `Array #1` box with real indexed cells, a `HashMap #1` box with real key → value rows, a `Stack #1` growing and shrinking — not abstract counters, the literal contents of the structures your code built, updating live as playback advances through the real sequence of operations. Play/pause it, or drag the scrubber to step through by hand.

The mechanic the whole project is built to protect: **amortized analysis**. A sliding window with an inner `while` loop looks O(n²) to anyone reading it. The counter proves it's closer to O(n), because each element enters and leaves the window at most once. Level 5 (Longest Substring Without Repeating Characters) is built specifically to land that surprise — see it for yourself by picking the naive "re-check the whole window" distractor and comparing its growth curve to the optimal one.

## Why real Python, not a mock interpreter

Every submission runs in [Pyodide](https://pyodide.org/) (CPython compiled to WebAssembly) inside a Web Worker. That means:

- Correctness is judged by actually executing the code, not pattern-matching it.
- A player's infinite loop can't freeze the app — the worker is killed and respawned after a 5-second timeout, and you get a plain-language message instead of a stack trace.
- The complexity measurement is deterministic: instrumented data structures (`HashMap`, `HashSet`, `Array`, `Stack`, `Deque`, `Heap`) count every operation they perform, so the same submission produces the same operation counts on every device — no wall-clock timing noise.
- The same instrumentation doubles as a trace: every call is logged with its actual arguments and return value (`Counter.trace` — struct id, op name, key/index/value as applicable) in chronological order. Scoring uses the weighted op count; the memory-reveal replays the raw call sequence into real structure contents — same instrumentation, two different consumers. A value that's itself another tracked structure (an `Array` stored as a `HashMap` value, as in Group Anagrams) is logged as a `{"__ref__": "Array#3"}` pointer rather than inlined, so the reveal renders it as a link between boxes instead of trying to flatten arbitrary nesting.

## Visual design

The interface is still restrained — one accent color for anything interactive, no clutter, nothing on screen that isn't earning its place — but "minimal" was drifting into "flat and unfinished" before this pass. The fix wasn't more elements, it was more craft on the ones already there: real elevation, a considered light mode, and color that carries information instead of decoration.

**Typography** — the app referenced `"JetBrains Mono"` in its font stack from the very first build but never actually loaded it, so every code block had silently been rendering in whatever generic monospace the OS shipped the whole time. `index.html` now loads Inter (UI) and JetBrains Mono (code) from Google Fonts with `display=swap`; `style.css` points `--font-ui`/`--font-code` at them with sane fallback stacks for the brief pre-load window. Card typography also got real hierarchy instead of everything living at `text-xs`/`text-sm` with a 2px gap between title and body: level-card titles are `text-base font-semibold`, descriptions moved to `text-sm` with more line-height, category headings bumped to `text-lg`/`text-xl`.

**Card treatment** — every glyph (category icons, feature icons, the "how it works" step numbers) now sits in a soft tinted badge instead of bare colored text: a rounded chip whose background is a 16%-alpha wash of its own color. That's one CSS rule (`.icon-badge` in `style.css`, using `color-mix(in srgb, currentcolor 16%, transparent)`) — because it keys off `currentcolor` rather than a fixed value, the same class works for the single accent color *and* for five different per-category colors without any per-instance CSS, just whatever `color` is already set inline or via a utility class. Interactive cards also get a hover lift on desktop (`-translate-y-0.5` plus the elevated shadow) instead of just a border-color change.

**Light and dark mode**, both first-class, everywhere the app renders (not just the homepage):
- Every color in the app is a CSS custom property, defined once for dark (`:root` in `src/style.css`) and overridden under `:root[data-theme="light"]`. Nothing is hardcoded per-component, so both themes stay in sync by construction rather than by remembering to update two places.
- A tiny inline script in `index.html`, before any other tag, reads `localStorage` (or falls back to `prefers-color-scheme`) and stamps `data-theme` onto `<html>` synchronously — the very first paint is already the right theme, no flash of the wrong one.
- `src/composables/useTheme.js` mirrors that into reactive state for the `☀`/`☾` toggle (`ThemeToggle.vue`, in the header of every view) and persists explicit choices back to `localStorage`. The glass toggle (`GlassToggle.vue`) follows the header only on `HomeView` and `LevelSelectView` — `LevelView`'s header is already back/title/stars/hints/theme, and a sixth 44px control started truncating level titles, so glass mode there is one tap away via the back button instead of crowding the in-game header further.
- Semantic colors aren't just inverted — they're independently tuned per theme so text stays readable: light mode's `warn` amber, for instance, is a full shade darker than dark mode's, because the lighter value that reads fine on near-black fails 4.5:1 contrast on white. Verified by computing WCAG contrast ratios for every text/background pairing in both themes, not just eyeballed — this is also how the light-mode accent green got caught and darkened (`#16A34A` read fine as a button fill but only hit 3.3:1 as text on white; `#15803D` clears 4.5:1).
- Category colors and the particle field follow the same pattern — `categories.js` stores a `{dark, light}` pair per category, and `ParticleField.vue` reads the live CSS custom property values (via a `MutationObserver` on `data-theme`) instead of hardcoding hex, so a mid-session toggle updates already-running particles on the next frame.

**The accent is green** (`#4ADE80` dark / `#15803D` light). It's deliberately a different hue from `good` (teal, `#2DD4BF` / `#0F766E`) rather than two shades of the same green — the first pass picked greens only ~5° apart on the color wheel, which read as visually identical in a badge next to a star rating. Category colors (blue/cyan/violet/pink/indigo) were already chosen to avoid the accent, so they didn't need to move.

**Depth and hierarchy**, applied through `src/style.css` rather than per-component, so it's consistent by default:
- Every `rounded-card` surface gets a real shadow (`--shadow-card`), tuned separately per theme — soft and dark in dark mode, soft and diffuse in light mode where shadows are what actually separates a white card from a near-white background.
- Primary calls-to-action (`.btn-primary` — the homepage CTA, Run, Done) get a subtle gradient and a colored glow shadow instead of a flat fill, with a brightness lift on hover and a scale-down on press.
- The page background is a very subtle radial gradient, not a flat fill — enough to add depth without reading as decoration.
- Color-scheme-affecting properties (`background-color`, `border-color`, `color`) transition smoothly app-wide so toggling themes doesn't snap.

**Syntax highlighting** (`src/lib/highlightPython.js`) — a small regex tokenizer, not a real parser, applied to every code surface: the skeleton, filled slots, and candidate options in the bottom sheet. It reuses the app's existing semantic colors for a second purpose rather than adding new hues — keywords get the interactive accent, our tracked structures (`HashMap`, `Array`, ...) get "good" since they're the right tool, string/number literals share "warn" the way many editor themes group literals. The code block is meant to be the hero of this UI; flat single-color text was working against that.

**Category colors** (`src/lib/categories.js`) — each category gets one hue (used only for its glyph, a 3px card accent border, and progress bars), chosen to avoid colliding with the app's semantic meanings (good/warn/bad) or the primary accent. This is wayfinding, not the primary accent — buttons and other interactive elements stay on the single main accent color everywhere.

**Glassmorphism** is a second, independent toggle (`◇`/`◆`, next to the theme toggle) rather than baked into light/dark, so all four combinations exist: `data-theme` and `data-style="glass"` are separate attributes on `<html>`, each with its own `localStorage` key and its own FOUC-avoiding line in the `index.html` inline script. Turning it on doesn't swap colors — it swaps `--color-surface` for a translucent value and adds `backdrop-filter: blur(20px) saturate(160%)` to every `.rounded-card`/`.rounded-sheet`, via the same centralized base-layer rule that already applies the elevation shadow, so no component needed touching. It reads best where there's real content behind the glass to blur — `CandidateSheet` and `ResultPanel` sliding up over the code block are the clearest examples, not a plain card sitting on an empty background.

**Difficulty dots and progress bars** on level-select cards — both already existed as data (`level.difficulty`, star counts) but had no visual representation before.

**A star-pop animation** on the result panel — each earned star scales in with a staggered delay. Respects `prefers-reduced-motion` like everything else (the global rule in `style.css` collapses all animation/transition durations to near-zero).

**`ParticleField.vue`** on the homepage — a lean canvas background, no dependency, disabled entirely under reduced motion.

## Stack

| Layer | Choice |
|---|---|
| Framework | Vue 3 (`<script setup>`, Composition API) |
| State | Pinia |
| Build | Vite |
| Styling | Tailwind CSS v4 |
| Python runtime | Pyodide, in a Web Worker |
| Persistence | IndexedDB (`idb-keyval`) for stars and unlocks |
| Content | JSON level packs, validated against a schema at load time |
| PWA / offline | `vite-plugin-pwa` (Workbox) — precaches the app shell, runtime-caches the Pyodide CDN bundle and level packs, installable via a real manifest + icon set |

## Responsive design

The core loop (`LevelView`, `CandidateSheet`, `ResultPanel`) is still designed mobile-first — one-handed, bottom sheets, 44px targets — but everything now scales up cleanly through Tailwind breakpoints rather than staying pinned to a phone-width column:

- `HomeView` and `LevelSelectView` gain a wider max-width and multi-column grids (features, categories, level lists) from `sm:`/`lg:` up, with the homepage hero going two-column (copy + live demo side by side) at `md:`.
- `CandidateSheet` and `ResultPanel` stay bottom sheets on phones, but at `sm:` and up they cap at `max-w-lg`, center via `mx-auto` (not `transform`, so it doesn't fight the slide-in/drag-to-dismiss animations), and round all four corners instead of just the top — reading as a floating modal rather than an edge-to-edge sheet.
- `HomeView`'s background is a lightweight canvas particle field (`ParticleField.vue`, no dependency — plain `requestAnimationFrame` and `<canvas>`), capped at 70 particles and disabled entirely under `prefers-reduced-motion`.

## Project layout

```
public/levels/          JSON level packs, fetched at runtime (manifest.json + one file per pack)
src/
  workers/               Pyodide worker: init / run / timeout / respawn protocol
  python/                runtime.py (instrumented structures + operation counter)
                          harness.py (correctness tests + scaling runner)
  lib/                    classify.js (growth-curve fitting), template.js (slot substitution),
                          levelSchema.js + validateLevel.js (level JSON schema/semantics),
                          categories.js (family -> display metadata incl. per-theme color),
                          traceState.js (replays a trace into real structure contents),
                          highlightPython.js (syntax-highlighting tokenizer)
  composables/            usePyodide, useLevel, useScoring, useFocusTrap, useTheme, useGlass
  stores/                 session.js (current run), progress.js (stars/unlocks, per-category)
  components/             CodeCard, SlotChip, CandidateSheet, ResultPanel,
                          ComplexityBadge, GrowthChart, HintLadder, MemoryReveal,
                          HomeDemo, ParticleField, ThemeToggle, GlassToggle
  views/                  HomeView, LevelSelectView, LevelView
scripts/                  gen-icons.mjs (regenerates public/icons/* from icon-source.svg via sharp)
```

## Categories

Levels are grouped for display by their `family` field, independent of which pack file they live in — so a category is a UI concept, not a file. Each category also carries a `color` (used for its glyph, card accent border, and progress bar — see Visual design below). Progression is per-category: the first level of every category is open from the start, and each later level needs the previous one (in that same category) to have at least one star. The home screen and `/levels#<family>` both read this grouping via `src/lib/categories.js`.

| Family | Title | Levels |
|---|---|---|
| `hash` | Hash Maps | Two Sum, Contains Duplicate, Valid Anagram, Group Anagrams |
| `window` | Sliding Window | Longest Substring Without Repeating Characters |
| `stack` | Stacks | Valid Parentheses, Daily Temperatures, Evaluate Reverse Polish Notation |
| `heap` | Heaps | Kth Largest Element in an Array, Last Stone Weight |
| `twopointer` | Two Pointers | Two Sum II — Sorted Input, Container With Most Water |

Daily Temperatures deliberately mirrors the sliding-window level's amortization surprise, but with a stack: the resolve-loop looks O(n²), and a distractor that re-scans the stack on every pop actually *is* O(n²) — while the real amortized solution stays O(n) on the same adversarial input. Kth Largest Element pairs with Valid Anagram's bounded-space lesson: capping the heap at a fixed `k` turns a heap-of-everything's O(n log n) into O(n) time *and* O(1) space. Two Sum II is a deliberate callback to the very first level: same problem, but because the input is sorted, two pointers replace the hash map entirely — O(n) time with **zero** extra space instead of O(n).

## Adding a level

Levels are pure JSON — no code changes required. Add an entry to an existing pack file (or a new one, registered in `public/levels/manifest.json`), matching the schema in `src/lib/levelSchema.js`. Each level needs:

- A `skeleton` with `{{slot_id}}` markers
- One or more `slots`, each with `candidates` (code fragments). **Distractors should be correct-but-slow, not just wrong** — a candidate that fails outright teaches nothing about complexity. Verify this by hand: a distractor meant to be "correct" has to actually produce right answers on every test, not just look plausible — see the `heap-02` history for a case where two attempted "bugs" turned out to be algebraically identical to the correct answer.
- `tests` for correctness gating
- A `scaling.generator` (a Python snippet that builds `args` for a given `n`) — designed so the *optimal* solution never gets lucky early exits, or the growth curve will be noisy
- `par.time` / `par.space`, using one of the canonical complexity strings from `src/lib/classify.js`
- `hints` (revealed one at a time) and a `teaches` card (title + body) shown after the result
- A `family` matching an entry in `src/lib/categories.js` (or a new one added there)

The level loader validates every level against the schema and a few semantic rules (marker/slot consistency, canonical par strings) and fails loudly in dev if something's off. `npm test` validates every real level file the same way as part of the suite, so a broken marker or a bad par string fails CI instead of surfacing as a runtime error. After authoring, still verify empirically in the browser — run the optimal candidates and confirm 3 stars at the intended par, then run each distractor and confirm it either fails correctness or classifies worse, exactly as designed. A schema/semantic check can't catch a distractor that's accidentally *correct* (see the `heap-02` note above) — only actually running it can.

## Locked levels and deep links

Navigating straight to `/level/:id` for a level you haven't unlocked yet — a bookmarked link, a shared URL, typing it by hand — redirects to `/levels#<category>` instead of loading it. The check lives in a global `router.beforeEach` guard (`src/router/index.js`) that loads the level and its category chain and reuses the same `progress.isUnlocked` logic the level-select screen uses, so the two can't drift out of sync. An id that doesn't exist at all still reaches `LevelView`, which shows its own "not found" state.

## Memory reveal

`MemoryReveal.vue` (the "Watch it run" panel) doesn't just replay operation counts — it reconstructs the actual contents of every tracked structure at each step of playback:

1. `runtime.py` logs the real arguments and return value of every call (`HashMap.set(k, v)` records `key` and `value`; `Array.get(i)` records `index` and the value read; `Stack.pop()` records what came off), not just "an op happened." `Array(data)` also logs an `init` event for its starting contents — otherwise an input array wrapped from the player's test case would show up as empty until the first `.set()`.
2. `src/lib/traceState.js` is a pure function, `computeStateAtStep(trace, step)`, that replays events `0..step` into a plain-object mirror of each structure — an ordered cell list for `Array`, key→value rows for `HashMap`, a bag of chips for `HashSet`, a LIFO column for `Stack`. It recomputes from scratch on every step change rather than maintaining mutable state with undo, which is simple and fast enough at the trace sizes involved (capped at 500 events, typically under 100).
3. `MemoryReveal.vue` renders one box per structure, type-specific (indexed cells for an array, rows for a map, a growing column for a stack), highlighting whatever the current step just touched and captioning it in code form (`get("a") → miss`, `pop() → 5`).

A value that's itself a tracked structure — an `Array` stored as a `HashMap` value, as in Group Anagrams — is logged as `{"__ref__": "Array#3"}` and rendered as a pointer between boxes rather than inlined, so you can watch the actual reference graph the algorithm builds, not just its scalar values.

## Tests

```bash
npm test
```

Vitest, no DOM/component testing — the suite covers the pure logic the scoring model and the memory reveal depend on:

- `classify.test.js` — fixture growth curves for every canonical complexity, plus the amortized-linear-that-looks-quadratic case and the O(n) vs O(n log n) separation the spec was worried the ratio test couldn't make (least-squares can).
- `template.test.js` — slot substitution, including repeated markers and unmatched ones.
- `validateLevel.test.js` — schema and semantic validation run against the actual files in `public/levels/`, not fixtures, so a broken level fails the suite immediately.
- `useScoring.test.js` — the star-award rules (3/2/1, never rewarding an incorrect solution).
- `traceState.test.js` — state reconstruction for every structure type (overwrite-in-place vs duplicate on a repeated key, dedup on a repeated set-add, LIFO/FIFO ordering, nested-ref pointers), plus `describeEvent`/`formatValue`.
- `highlightPython.test.js` — tokenization round-trips (concatenating token text always reproduces the original line exactly), keyword/builtin/string/number/comment classification, and edge cases like an apostrophe inside a string or a number embedded in an identifier.

## Accessibility

Beyond the floor from the original spec (focus rings, `aria-label`s, contrast, `prefers-reduced-motion`), `CandidateSheet` and `ResultPanel` now trap focus properly: opening one moves focus inside it, Tab/Shift+Tab cycles within its buttons instead of leaking to the page behind it, Escape closes it, and closing (by any method) restores focus to whatever triggered it. That logic is one shared composable, `src/composables/useFocusTrap.js`, used by both — it also handles the two different ways they get shown (`CandidateSheet` toggles an `open` prop and stays mounted; `ResultPanel` is conditionally mounted by its parent), since both eventually need the same trap-and-restore behavior regardless of which one is closing.

## Running it locally

```bash
npm install
npm run dev
```

First load fetches the Pyodide runtime (~10 MB) from a CDN; the service worker caches it, so subsequent loads are fast. The service worker is only built in production (`devOptions.enabled: false` in `vite.config.js`), so to test install/offline behavior use:

```bash
npm run build
npm run preview
```

## Current scope

Four packs, twelve levels, across five categories (see above). Slot-filling only — no free-form code editing yet (editable code would bypass the instrumented structures the whole scoring model depends on). See `public/levels/*.json` for the level content and `src/python/runtime.py` for the instrumented structures each level is built on.
