# PRD: Interactive Left-Handed Guitar Chord Chart

## Goal

A single-page web app that turns a printed left-handed guitar chord chart into an interactive reference: every chord is displayed as a fretboard diagram and can be played back through the browser so the user hears its character. No backend, no accounts, runs entirely client-side.

## Chord Dataset

- 12 roots, spelled as on the source chart: `Ab, A, Bb, B, C, Db, D, Eb, E, F, F#, G`.
- 12 types: `major, minor, 6, 7, 9, m6, m7, maj7, dim, m7b5 (half-diminished), aug, sus4`.
- **144 chords total** (12 × 12). The source poster shows 132 because it has no half-diminished column — a print space constraint, not a musical one. Half-diminished is included; it is the ii chord of every minor key.
- `dim` is the diminished **triad** (R, ♭3, ♭5), not dim7. Full diminished 7th is out of scope.
- Chord formulas, as intervals from the root: `major` = R,3,5 · `minor` = R,♭3,5 · `6` = R,3,5,6 · `7` = R,3,5,♭7 · `9` = R,3,5,♭7,9 · `m6` = R,♭3,5,6 · `m7` = R,♭3,5,♭7 · `maj7` = R,3,5,7 · `dim` = R,♭3,♭5 · `m7b5` = R,♭3,♭5,♭7 · `aug` = R,3,♯5 · `sus4` = R,4,5.
- Voicings may omit the 5th (and, in 9 chords, the root) where the shape requires it — standard guitar practice. The formula test asserts that every sounded pitch class belongs to the chord, and that the 3rd (or 4th, for sus4) and any 7th/6th are present.
- Stored in a single `src/data/chords.json`, hand-authored from standard voicings — not scraped, not generated at runtime.
- One canonical voicing per chord. Each entry: root, type, six fret values (`0` = open, `x` = muted, integer = fret), six finger values (`0`–`4`), and `baseFret` (default `1`).
- Voicings are first position unless the shape requires otherwise; non-first-position chords carry their real `baseFret`.

## Diagram Rendering

- SVG, generated from chord data — no image assets.
- **Left-handed by default**: strings render left-to-right as high-E → low-E, so the low E string sits on the right. Nut at the top, frets running downward.
- Handedness toggle flips string order to right-handed (low-E on the left). Toggle state persists in `localStorage`.
- 5 fret rows shown per diagram.
- Open strings marked with `o` and unplayed strings with `x`, above the nut.
- `baseFret` number displayed beside the diagram when it is not `1`.
- Finger numbers `1`–`4` rendered inside the dots.
- Note name (e.g. `A`, `C#`, `E`) labelled per fretted/open string; the root note's dot is visually distinct from the others.

## Audio

- Karplus-Strong plucked-string synthesis via the Web Audio API. No sample files.
- Pitch derivation: standard tuning EADGBE = MIDI `40, 45, 50, 55, 59, 64`; a fret adds one semitone per fret. Muted (`x`) strings are not sounded.
- Four playback modes, user-selectable, mode persisted in `localStorage`:
  - **Strum down** (default) — low-to-high, 35ms between strings.
  - **Strum up** — high-to-low, 35ms between strings.
  - **Block** — all strings at 0ms offset.
  - **Arpeggio** — low-to-high, 250ms between strings.
- No user-facing volume, tone, or strum-speed controls in v1. Fixed, tuned defaults.
- The `AudioContext` is created lazily on first user interaction, to satisfy browser autoplay policy.
- Playback is re-triggerable: a new chord cuts off or overlaps the previous one without clicks/pops.

## Navigation and Layout

- **Grid view** (default): all chords in a 12-row × 12-column matrix, roots as rows and types as columns, mirroring the poster. Scrollable, responsive.
- **Focus view**: root selector + type selector, showing one enlarged diagram.
- **Search**: free-text input accepting shorthand (`Bbm7`, `F#dim`, `Ab maj7`, `C+`) and jumping to the match. Tolerant of case and spacing.
- **Type filter**: restrict the grid to one or more chord types.
- Clicking any diagram plays it in the current playback mode.

## Key-of-X Highlighting

- User selects a major key from a dropdown (or `None`, the default).
- A chord is diatonic to the key if **all** of its pitch classes are members of that key's major scale.
- Non-diatonic chords in the grid are dimmed; diatonic chords remain at full contrast.
- This is display-only — it never filters chords out or blocks playback.

## Ear-Training Mode

- A separate mode reached from the main UI.
- The app plays a randomly chosen chord and shows its root, but not its type or diagram.
- The user picks the type from 12 buttons. A replay button re-plays the same chord.
- On answer: correct/incorrect is shown, the diagram is revealed, and a running score (correct / attempted) updates.
- Score is session-only — not persisted.
- Two difficulty levels, because 12 types is too wide a guess pool cold:
  - **Basic** (default) — guess pool of 5: `major, minor, 7, maj7, m7`.
  - **All** — the full 12 types.

## Behaviour

- Fully keyboard accessible: chords focusable and playable via `Enter`/`Space`.
- Responsive down to 375px width; the grid becomes horizontally scrollable rather than reflowing chord diagrams.
- If the Web Audio API is unavailable, diagrams still render and a non-blocking notice explains that audio is unsupported.
- No network requests after initial page load.

## Out of Scope (for now)

- Any backend, user accounts, login, or persisted user data beyond `localStorage` preferences.
- Alternate tunings and capo support — standard EADGBE only.
- Multiple voicings or positions per chord.
- Tablature, scale diagrams, song libraries, or lesson content.
- Progression builder / chord sequencing playback.
- Audio export, MIDI output, or recording.
- Print stylesheet or PDF export.
- Offline support, service workers, or PWA install.
- Deployment/hosting — local dev server only for this version.

## Deferred to Future Versions

Explicitly requested as later additions, not v1:

- Master volume control (persisted).
- Strum speed control (10–120ms between strings, default 35ms).
- Tone / instrument character control (nylon-to-steel damping and brightness).
