# Interactive Left-Handed Guitar Chord Chart

## What This Is

A client-side SPA presenting 144 guitar chord diagrams (12 roots × 12 types), rendered left-handed by default, each playable through Web Audio synthesis. See `prd.md` for scope.

## Tech Stack

- React 18 + TypeScript (strict mode) + Vite.
- Web Audio API directly — no Tone.js, no audio libraries.
- Plain CSS modules. No component library, no Tailwind.
- Vitest for tests.
- No backend, no runtime dependencies beyond React.

## Architecture Preferences

- `src/data/chords.json` is the single source of truth for voicings, typed by `src/types/chord.ts`. Never hard-code chord shapes in components.
- That JSON is produced by `scripts/generate-chords.mjs`, an authoring tool that transposes 24 hand-authored shapes (plus open-position overrides) across the twelve roots. Edit the generator and re-run it; do not hand-patch the JSON, or the next run will silently overwrite the fix.
- Three isolated layers: **data** (chord definitions + music theory helpers), **audio** (synthesis engine, framework-agnostic, no React imports), **ui** (React components). The audio engine must be usable and testable without rendering anything.
- One `AudioContext` for the app lifetime, created lazily on first user gesture.
- Diagram rendering is a pure function of chord data + handedness. Handedness is a render-time string-order flip, never a second dataset.
- Music theory logic (pitch classes, diatonic membership, note naming) lives in plain functions in `src/lib/theory.ts`, not inside components.

## Code Style

- `camelCase` for functions and variables, `PascalCase` for components and types, `SCREAMING_SNAKE` for module-level constants.
- Function components with hooks only — no class components.
- Explicit prop types on every component. Avoid `any`.
- Comment why, not what.

## Coding Principles

- **Single responsibility.** Every function does one thing. If you need an "and" to describe what it does, split it.
- **Small functions.** If a function exceeds ~30 lines, it's probably doing too much. Extract sub-operations into their own functions with descriptive names.
- **No god classes.** Each class or module represents one clear concept. Decompose anything accumulating unrelated methods.
- **Composition over deep inheritance.** Combine small focused units rather than building hierarchies.
- **Descriptive names over comments.** `midiNoteForString()` needs no comment; `calc()` needs a refactor.
- **Fail early and clearly.** Validate chord data at load boundaries. Bad voicing data should throw loudly, not render a silently wrong diagram.

## Testing

- `chords.json` must have a unit test asserting that every voicing's sounded pitch classes match its chord formula (e.g. `m7` = root, ♭3, 5, ♭7). This dataset is the project's biggest correctness risk — a wrong fret is invisible on screen but audible on playback.
- Theory helpers (`theory.ts`) get unit tests. UI components do not need them.

## What NOT To Do

- Don't add sample/audio files — synthesis only.
- Don't add a router, state library, or backend.
- Don't build anything in the PRD's "Out of Scope" or "Deferred" sections, even if it seems like a natural next step.
- Don't mirror diagrams by duplicating data — flip at render time.
- Don't create an `AudioContext` on page load; browsers will block it.
