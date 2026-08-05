# Interactive Left-Handed Guitar Chord Chart

A printed chord chart tells you where to put your fingers. It can't tell you what the chord sounds like.

This is a single-page web app that fixes that: 144 guitar chord diagrams, rendered left-handed by default, every one of them playable in the browser. Click a chord and hear it.

No backend, no accounts, no audio files — the sound is synthesized on the fly.

## What's in it

**144 chords** — 12 roots (`Ab A Bb B C Db D Eb E F F# G`) × 12 types (major, minor, 6, 7, 9, m6, m7, maj7, dim, m7♭5, aug, sus4).

**Left-handed first.** Diagrams render with the low E string on the right, the way a left-handed player reads them. A toggle flips to right-handed. Handedness is a render-time string-order flip, not a second copy of the data, so the two can never drift apart.

**Four playback modes** — strum down, strum up, block chord, and arpeggio. Strums step 35 ms between strings; arpeggio 250 ms.

**Three ways to use it:**

- *Chart* — the full 12 × 12 grid, like the poster it replaces.
- *Single chord* — one large diagram with finger numbers and note names.
- *Ear training* — the app plays a chord and shows only its root; you name the quality. Basic mode narrows the pool to five common types, All opens it to twelve.

**Key highlighting.** Pick a major key and every chord that isn't diatonic to it dims. A chord counts as diatonic when *all* of its notes belong to the key's scale, so it correctly keeps Am6 in G major while dropping Em6.

**Search** accepts the shorthand you'd actually type: `Bbm7`, `F#dim`, `Ab maj7`, `C+`, `Cmin7`. Case matters in one place only — `M7` is a major 7th, `m7` a minor 7th.

Handedness and playback mode persist between visits.

## Running it

Requires Node 18 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

```bash
npm test      # unit tests
npm run build # production build
```

## How the chord data works

`src/data/chords.json` is the single source of truth for every voicing. It is **generated**, not hand-typed:

```bash
node scripts/generate-chords.mjs
```

The generator holds 24 hand-authored movable shapes — an E-shape and an A-shape for each of the twelve chord types — plus 19 open-position overrides for the chords where a barre would be the wrong answer (open C, D, G, E6, Em6, A, A6). Each root uses whichever anchor puts the shape lowest on the neck. Transposing shapes across roots is arithmetic, and doing it by hand would be 144 chances to mistype a fret.

**Edit the generator, not the JSON** — the next run overwrites hand-patched files.

### Why this is tested so heavily

A wrong fret is invisible on a diagram and obvious the moment you play the chord. `src/data/chords.test.ts` therefore checks all 144 entries against their chord formulas: every sounded pitch class must belong to the chord, the defining tones must be present, and the shape must be physically coherent. The 5th may be dropped, and the root may be dropped on 9 chords, because that's what guitarists actually do.

Around 1,070 tests run in under two seconds. The dataset accounts for most of them.

## How the audio works

Karplus-Strong plucked-string synthesis through the Web Audio API — a burst of seeded noise fed through a delay line whose length sets the pitch, lowpass-filtered on each pass so the high harmonics decay first.

Two decisions worth knowing about:

- The waveform is rendered into a `Float32Array` by a pure function rather than wired up as a live `DelayNode` feedback loop. That makes it unit-testable without an `AudioContext`, and avoids the delay-time quantisation that pushes high notes out of tune in the node-graph version.
- The noise burst uses a seeded PRNG, not `Math.random()`. Output is reproducible, so a test can assert the thing actually oscillates at the frequency it claims.

One `AudioContext` for the app's lifetime, created lazily on the first click because browsers block audio started outside a user gesture. Buffers are cached per MIDI note, so every chord after the first is instant. Switching chords ramps the previous one down over 30 ms instead of cutting it — stopping a buffer mid-cycle clicks.

## Layout

```
src/
  data/     chord voicings + the validator that guards them
  lib/      music theory: pitch classes, formulas, note spelling, query parsing
  audio/    synthesis and playback — framework-agnostic, no React imports
  components/  React UI
scripts/    the chord generator (authoring tool, not shipped)
```

The three layers are deliberately isolated: the audio engine can be driven and tested without rendering anything, and the theory helpers know nothing about either.

## Built with

React 18, TypeScript (strict, plus `noUncheckedIndexedAccess`), Vite 6, Vitest 2, plain CSS modules. No component library, no state library, no audio library, no router. React is the only runtime dependency.

## Scope

Deliberately left out for now: alternate tunings and capo, multiple voicings per chord, tablature, scales, song libraries, progression building, audio export, and offline/PWA support. Volume, strum-speed and tone controls are planned for a later version.

## Origin

Inspired by the printed left-handed pocket chord charts guitarists keep in their case. The voicings here are derived from standard shapes and validated against chord formulas rather than transcribed from any particular chart.
