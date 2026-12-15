# Decisions (changes from METHOD.md)

## Phase 1
- **Kept Vite 5, React 18, Tailwind 3.** Vitest 5 needs Node 22 (machine has Node 20), so Vitest 3 is used. Upgrade Vite/Tailwind/React later if wanted.
- **No `vite-plugin-cesium`.** It injects a blocking `<script src=Cesium.js>`, so Cesium was not lazy. Instead `cesium` is bundled behind a dynamic `import()` (own 4.1 MB / 1.1 MB gzip chunk) and `scripts/copy-cesium.mjs` copies workers and textures to `public/cesium`.
- **No GSAP ScrollTrigger or Lenis yet.** Scroll progress is `scrollY / (scrollHeight - innerHeight)` with an rAF lerp; native scroll plus the lerp already gives the smoothing. Revisit in phase 2 if caption timelines need GSAP.
- **Old site removed.** The previous pages/components are replaced; they remain in git history on `main`.
- **Camera interpolation:** monotone cubic Hermite per channel (longitude unwrapped, height in log space). Smooth like Catmull-Rom but never overshoots, and holds stay flat.
- **Glide arcs rise.** Malaysia and Odisha glides climb mid-way (1,400-1,500 km) so the long sideways hops read as a flight, not a ground-skim. "Monotonic altitude" therefore applies to `STRAIGHT_ZOOM` and to the glide path outside the glides (tested).
- **Tilted views** step the camera back so the tilt stays centred on the waypoint's lon/lat.
- **No-token fallback imagery** (bundled Natural Earth) so the project runs before a token exists.
- **Skip to explore** jumps to the end of the descent (Chennai). The hub itself is phase 3.
- Orbit "slow rotation" skipped (conflicts with scroll-only driving); revisit in phase 2.

## Phase 2
- **Caption animation in CSS, not GSAP.** The active chapter (from scroll progress) flips `data-active`; CSS staggers the lines in. Captions stay real DOM text in normal scroll flow.
- **Chapter progress:** a thin accent line fills down the chapter dots with overall progress.
- **Theme shift:** `scroll/looks.ts` interpolates (in log altitude, 8,000 km to 300 km) between a navy space palette and a warm earthy daylight palette, written to `--scrim` and `--accent` on `:root` each frame. Text stays white on both scrims for contrast.
- **Odisha overlay is DOM, not Cesium entities.** Pins are projected from lon/lat to screen each frame (`GlobeEngine.project`); the pulsing rings and radar sweep are CSS, so nothing needs a continuous render loop. Labelled "illustrative overlay"; no data implied.
- **Loading screen** waits for the first camera pose and for the tile queue to drain, capped at 8 s (`READY_TIMEOUT_MS`).
- **Reduced motion and no WebGL share one `StaticStory`** (stacked chapters, original CSS grid-and-gradient backdrop, skip link to a placeholder "Explore" block until phase 3). WebGL is feature-detected up front, and a failed Cesium start (or chunk load) falls back to it too.
- **Fonts:** Fraunces (display, captions) and DM Sans (text), self-hosted via `@fontsource-variable`. Readout stays on the system mono font.
- **Pacing untouched:** every chapter is still 100vh (1100vh total). Chapter 9 is the densest; tune after you've felt it.
- Copy comes from `DESIGN.md`. FACT-CHECK / CONFIRM / ADD MEMORY tags are comments in `src/content/story.ts`. The lecturer in chapter 5 stays unnamed; chapter 1 shows no year, name or city.

## Phase 3
- **One globe, two modes.** `Descent` keeps the single Cesium engine alive and, when a hub section is in the URL, hides the chapters and shows `<Hub>` over it. No second engine, no tile reload, and the descent flows straight into the hub. The hub backdrop drifts +/-25 degrees around Chennai over 90 s and renders at ~10 fps.
- **Hand-off:** resting on the last chapter for 2 s opens `#/timeline` (scrolling back up cancels). "Skip to explore" just scrolls there, so it takes the same path.
- **Routing is a ~40-line hash hook (`hub/route.ts`)**, not react-router. Removed the unused `react-router-dom`, `framer-motion` and `lucide-react`; added `motion` for panel and card transitions.
- **Reduced-motion and no-WebGL visitors** get the static story, whose "Enter the hub" link opens the same hub over the static backdrop. `MotionConfig reducedMotion="user"` trims hub animation.
- **Focus management:** each panel moves focus to its `h1` when it opens.
- **Lab** is a placeholder panel so the route and dock entry exist; phase 4 fills it.
- **Contact is `mailto:` only** (no form). **Resume is not linked**: `public/static/resume.pdf` contains a phone number, which breaks ground rule 2. `profile.resumeUrl` is `null` and Contact shows "Resume PDF coming soon". Supply a phone-free PDF and set the URL. That file is still copied into every build, so remove or replace it before this ships.
- **Project cards** show only facts from `DESIGN.md`: "what I built" is the summary and bullet list, and a stack appears only where the source names one. Rice Fallow Radar carries "No results yet". PMY is shown unexpanded (CONFIRM).
- **Timeline fly-to** (optional in the brief) not built. **Agritix** shows the default "Summer 2026, 3 months".

## Phase 4
- **Logic is pure and tested (`src/lab/*.ts`), rendering is separate (`*Game.tsx`).** A seeded RNG (`rng.ts`) makes the tests deterministic. 11 tests cover scoring, the scripted bot, chains, the 45 s clock and the off-root penalty.
- **Lab is lazy.** `sections/Lab.tsx` is loaded with `React.lazy` from the hub: its own ~7 kB gzipped chunk, fetched only when the Lab opens. No game engines, no audio, all art is inline SVG.
- **Measure the Radicle:** the player's two clicks are snapped to the nearest point on the root, and the measured length is the arc between them. Score = 100 minus length error (zero at 30% off) minus 2 points per unit a click lands more than 12 units from the root, so clicking in empty space near the ends does not game it. Mouse, touch and keyboard (arrows move a crosshair, Enter places). Scale (10 units = 1 mm) is simulated and labelled.
- **Ripe or Rotten?:** swipe (pointer events), arrow keys, or buttons. The bot's accuracy is scripted (exactly 8 of 10 right, shown as 80%), its progress ticks along on a timer, and its final score is fixed up front so the result does not depend on how fast the player is. Every bot score is labelled "simulation".
- **Fallow Finder:** 6x6 grid of real buttons (arrow keys move focus), 45 s, +10 times a chain multiplier (up to 3x), -5 and a broken chain for a wrong tap, tapped fields rest as "sown" for 1.5 s. State cues use glyphs as well as colour. The clock ticks every 100 ms.
- **Pausing:** `useGameClock` skips ticks while `document.hidden` and caps dt, so the clock cannot jump when the tab returns. Checked by forcing `document.hidden`: the countdown stayed put for 3 s.
- **Scores:** best per game in `localStorage` (try/catch), shown on the Lab menu. Each game also has its own "Playful demo" label.
- Not built: sound, the optional quiz and Konami easter egg. `// FACT-CHECK` on the closing "milliseconds" line in the radicle game.

## Hub redesign (docs/HUB_REDESIGN.md)
- **Look: variant 2 of two mock-ups** (neutral black, one ice-blue accent `#9bd7ff`, Newsreader italic display, DM Sans text, tiny ring-and-dot markers, full-height left panel). The descent keeps Fraunces; the hub uses `font-hub`. The hub root re-declares `--accent`, because `Descent` writes an altitude-driven accent (green in space, orange by day) to `:root` that must not leak into the hub.
- **Landmarks are scattered worldwide** (the brief's idea, widened on request): Marina Beach, Pyramids of Giza, Genghis Khan statue, Petronas Towers, Colosseum, Moai, Christ the Redeemer. Konark is gone. All of it lives in `content/landmarks.ts`; a test keeps every marker more than 8 degrees apart and one per section.
- **Seven sections, not six.** The final-year project is its own landmark (`rice-fallow`), so `RiceFallow.tsx` renders that one project and `Projects.tsx` shows the others. Both use `ProjectCard`, so there is one copy of the text. Routes: `#/explore` (globe), `#/<section>` (that landmark open), `#/all` and `#/all/<section>` (Show all).
- **Pull-back is a direct climb, not the descent run backwards.** Reversing the path would revisit Malaysia and Odisha. It is one sine-eased tween over 6 s (log height, shortest longitude) from Chennai to the resting globe. Landmark fly-ins and the way back use the same tween (`globe/explore.ts`, tested).
- **Flights interpolate the look-at point, not the camera position.** The first version lerped camera position and tilt separately, so at altitude the camera still pointed near the horizon and the globe slid off the bottom of the screen. Now the ground point at screen centre, height and tilt are interpolated and the camera is derived each frame (`fromLookAt`/`toLookAt`, the same step-back maths as `cameraAt`), so the globe stays centred throughout. The title, counter, hint and markers stay hidden until the pull-back settles, then fade in. The climb holds over Chennai for the first 40% (height and tilt change, the view does not slide), then drifts to the resting globe. Sliding sideways while still low swept the camera over tiles that had not loaded, which showed as a hard seam between sharp and blurry imagery.
- **The descent now waits at Chennai.** The 2 s auto hand-off is gone. The last chapter shows a "Dive deeper" button (after its caption), and only pressing it starts the pull-back. "Skip to explore" lands on the same chapter, so it uses the same button.
- **Cesium's own controller does drag, wheel and pinch**, with tilt, look and translate off and a 1,500 to 30,000 km height range. Our code only reads the camera (`getCamera`), spins it (`rotate`) and tweens it. A drag cancels a pull-back or return flight.
- **Far-side markers are culled with one dot product** (`camera . point >= |point|^2`). Cesium's `EllipsoidalOccluder` is not exported in this version.
- **Camera framing:** a landmark is parked beside the panel (desktop) or above the bottom sheet (phone) by shifting the look-at point. Cesium's 60 degree field of view runs along the *longer* screen side, which the first version got wrong on phones (tested).
- **Auto-rotation** turns the globe about its axis at 2 degrees/s after 4 s of stillness, at about 30 fps. It holds still while the pointer is over a marker so the marker can be clicked. Flights and drags draw every frame; with a panel open and the camera parked the loop does no work.
- **Markers are HTML buttons** placed each frame (44 px hit area). Tab cycles them in section order; Enter opens; tabbing to one on the far side turns the globe to it; Escape closes the panel and returns focus to the marker. Label shows on hover, focus, or for the marker nearest the centre.
- **Discovery:** the found set is in `sessionStorage` (try/catch). After 10 s without a new find, a hint names the compass direction of the nearest unopened landmark from the current view centre.
- **Show all** reads the same section components as the panel (headings become h2 inside `InPage`, and focus is not stolen). The globe behind it runs at about 15 fps, 0.75 resolution scale, no input, paused while the tab is hidden.
- **Reduced motion and no WebGL** land in Show all over the static backdrop. The static story is kept as the first-visit stand-in for the descent, and its link now opens `#/all`.
- **Removed:** the dock, the frosted `.glass` style, the 90 s heading drift and the 10 to 30 fps drift loop. Lab, About and Projects went single-column to fit the 560 px panel.
- **Not done / not measured:** no phone frame-rate numbers, no naive-user test of the hint, no real-pointer click test while the globe is spinning (clicks were checked through the DOM, hover-hold was checked by reasoning only).

## v4: the embroidered map (replaces the globe, the descent and the hub)
- **Why cloth.** "From up here, a farm is just a colour" is the first line of the story. Crop rows from above look like stitches, a segmentation mask is a cross-stitch chart, and Chennai's old name is also the name of a cloth. The content did not change; only what carries it.
- **One page, ordinary anchors.** The hub, its router and the "Show all" mode are gone, so there is one copy of every section. `main.tsx` rewrites the old `#/` links.
- **Own renderer, no 3D library.** Each stitch is one instanced quad, shaded as a twisted two-ply thread. Draw order is sewing order, so "sewing" a patch is only a higher instance count. Cesium, motion and the old fonts were removed; the only added package is the Anek Latin font.
- **The camera** follows van Wijk and Nuij's zoom-and-pan path, driven by scroll through a critically damped spring. Nothing is drawn while nothing moves.
- **The map is made up in one way only:** the colours of the land are a decorative climate-like pattern, not data. The coastlines are Natural Earth.
- **The final-year project stays mostly unsown:** bare cloth and dashed outlines, because it has no results yet.
- **Reduced motion or no WebGL2** shows `StillStory`: the same patches (or only the words) as a page to read.
- **Measured** in headless Chrome on one Mac: 60 fps through the whole story at 1440x900 (2x) and at 390x844 (3x, CPU slowed 4 times). Text paints at about 0.1 s; sewing the map then blocks for about 0.5 s (1.9 s with the slowed CPU). Not measured on a real phone.
