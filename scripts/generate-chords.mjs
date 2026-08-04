/**
 * Authoring tool — NOT part of the runtime bundle.
 *
 * Expands hand-authored movable shapes across all twelve roots and writes
 * src/data/chords.json. The shapes and the open-position overrides below are
 * the hand-authored part; transposing them is mechanical and better done by
 * arithmetic than by typing 144 entries.
 *
 * Run with: node scripts/generate-chords.mjs
 * Then run `npm test` — src/data/chords.test.ts validates every entry against
 * its chord formula.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT_NAMES = ['Ab', 'A', 'Bb', 'B', 'C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G'];

const CHORD_TYPES = [
  'major', 'minor', '6', '7', '9', 'm6',
  'm7', 'maj7', 'dim', 'm7b5', 'aug', 'sus4',
];

const ROOT_PITCH_CLASS = {
  Ab: 8, A: 9, Bb: 10, B: 11, C: 0, Db: 1,
  D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7,
};

/** Open-string pitch classes, low-E first. */
const OPEN_STRING_PC = [4, 9, 2, 7, 11, 4];

/**
 * Movable shapes as offsets from the root fret. `x` mutes the string.
 * `e` shapes put the root on the 6th string, `a` shapes on the 5th.
 */
const SHAPES = {
  major: {
    e: { frets: [0, 2, 2, 1, 0, 0], fingers: [1, 3, 4, 2, 1, 1] },
    a: { frets: ['x', 0, 2, 2, 2, 0], fingers: [0, 1, 3, 3, 3, 1] },
  },
  minor: {
    e: { frets: [0, 2, 2, 0, 0, 0], fingers: [1, 3, 4, 1, 1, 1] },
    a: { frets: ['x', 0, 2, 2, 1, 0], fingers: [0, 1, 3, 4, 2, 1] },
  },
  '6': {
    e: { frets: [0, 'x', 2, 1, 2, 'x'], fingers: [1, 0, 3, 2, 4, 0] },
    a: { frets: ['x', 0, 2, 2, 2, 2], fingers: [0, 1, 3, 3, 3, 3] },
  },
  '7': {
    e: { frets: [0, 2, 0, 1, 0, 0], fingers: [1, 3, 1, 2, 1, 1] },
    a: { frets: ['x', 0, 2, 0, 2, 0], fingers: [0, 1, 3, 1, 4, 1] },
  },
  '9': {
    e: { frets: [0, 2, 0, 1, 0, 2], fingers: [1, 3, 1, 2, 1, 4] },
    a: { frets: ['x', 0, 2, 4, 2, 3], fingers: [0, 1, 2, 4, 2, 3] },
  },
  m6: {
    e: { frets: [0, 'x', 2, 0, 2, 'x'], fingers: [1, 0, 3, 1, 4, 0] },
    a: { frets: ['x', 0, 'x', 2, 1, 2], fingers: [0, 1, 0, 3, 2, 4] },
  },
  m7: {
    e: { frets: [0, 2, 0, 0, 0, 0], fingers: [1, 3, 1, 1, 1, 1] },
    a: { frets: ['x', 0, 2, 0, 1, 0], fingers: [0, 1, 3, 1, 2, 1] },
  },
  maj7: {
    e: { frets: [0, 2, 1, 1, 0, 0], fingers: [1, 4, 2, 3, 1, 1] },
    a: { frets: ['x', 0, 2, 1, 2, 0], fingers: [0, 1, 3, 2, 4, 1] },
  },
  dim: {
    e: { frets: [0, 1, 2, 0, 'x', 'x'], fingers: [1, 2, 3, 1, 0, 0] },
    a: { frets: ['x', 0, 1, 2, 1, 'x'], fingers: [0, 1, 2, 4, 3, 0] },
  },
  m7b5: {
    e: { frets: [0, 1, 0, 0, 'x', 'x'], fingers: [1, 2, 1, 1, 0, 0] },
    a: { frets: ['x', 0, 1, 0, 1, 'x'], fingers: [0, 1, 2, 1, 3, 0] },
  },
  aug: {
    e: { frets: [0, 3, 2, 1, 1, 0], fingers: [1, 4, 3, 2, 2, 1] },
    a: { frets: ['x', 0, 3, 2, 2, 'x'], fingers: [0, 1, 4, 2, 3, 0] },
  },
  sus4: {
    e: { frets: [0, 2, 2, 2, 0, 0], fingers: [1, 2, 3, 4, 1, 1] },
    a: { frets: ['x', 0, 2, 2, 3, 0], fingers: [0, 1, 2, 3, 4, 1] },
  },
};

/**
 * Which anchor each root uses — whichever puts the shape lowest on the neck.
 * 6th-string roots: E 0, F 1, F# 2, G 3, Ab 4.
 * 5th-string roots: A 0, Bb 1, B 2, C 3, Db 4, D 5, Eb 6.
 */
const ANCHOR_BY_ROOT = {
  E: 'e', F: 'e', 'F#': 'e', G: 'e', Ab: 'e',
  A: 'a', Bb: 'a', B: 'a', C: 'a', Db: 'a', D: 'a', Eb: 'a',
};

const ANCHOR_STRING = { e: 0, a: 1 };

/**
 * Open-position voicings that beat the transposed shape. Absolute frets, and
 * every one of these sits at baseFret 1.
 */
const OVERRIDES = {
  'E|6': { frets: [0, 2, 2, 1, 2, 0], fingers: [0, 2, 3, 1, 4, 0] },
  // Open A and A6 would otherwise collapse to a one-finger barre; nobody plays
  // them that way.
  'A|major': { frets: ['x', 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0] },
  'A|6': { frets: ['x', 0, 2, 2, 2, 2], fingers: [0, 0, 1, 2, 3, 4] },
  'E|m6': { frets: [0, 2, 2, 0, 2, 0], fingers: [0, 2, 3, 0, 4, 0] },
  'C|major': { frets: ['x', 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0] },
  'C|7': { frets: ['x', 3, 2, 3, 1, 0], fingers: [0, 3, 2, 4, 1, 0] },
  'C|maj7': { frets: ['x', 3, 2, 0, 0, 0], fingers: [0, 3, 2, 0, 0, 0] },
  'C|6': { frets: ['x', 3, 2, 2, 1, 0], fingers: [0, 4, 2, 3, 1, 0] },
  'D|major': { frets: ['x', 'x', 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2] },
  'D|minor': { frets: ['x', 'x', 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1] },
  'D|7': { frets: ['x', 'x', 0, 2, 1, 2], fingers: [0, 0, 0, 2, 1, 3] },
  'D|maj7': { frets: ['x', 'x', 0, 2, 2, 2], fingers: [0, 0, 0, 1, 1, 1] },
  'D|m7': { frets: ['x', 'x', 0, 2, 1, 1], fingers: [0, 0, 0, 2, 1, 1] },
  'D|6': { frets: ['x', 'x', 0, 2, 0, 2], fingers: [0, 0, 0, 2, 0, 3] },
  'D|m6': { frets: ['x', 'x', 0, 2, 0, 1], fingers: [0, 0, 0, 3, 0, 1] },
  'D|sus4': { frets: ['x', 'x', 0, 2, 3, 3], fingers: [0, 0, 0, 1, 3, 4] },
  'G|major': { frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3] },
  'G|7': { frets: [3, 2, 0, 0, 0, 1], fingers: [3, 2, 0, 0, 0, 1] },
  'G|maj7': { frets: [3, 2, 0, 0, 0, 2], fingers: [3, 2, 0, 0, 0, 1] },
};

function rootFret(root, anchor) {
  const stringPc = OPEN_STRING_PC[ANCHOR_STRING[anchor]];
  return (((ROOT_PITCH_CLASS[root] - stringPc) % 12) + 12) % 12;
}

/**
 * Drops fingers from strings that turned out open or muted, then compacts the
 * remaining numbers back down to 1..4 keeping their order. A barre shape played
 * at fret 0 needs no barre, so `[1,3,4,2,1,1]` on open E becomes `[0,2,3,1,0,0]`
 * — the fingering a guitarist actually uses.
 */
function normalizeFingers(frets, fingers) {
  const used = [
    ...new Set(
      fingers.filter((finger, index) => {
        const fret = frets[index];
        return finger > 0 && fret !== 'x' && fret !== 0;
      }),
    ),
  ].sort((a, b) => a - b);

  const renumbered = new Map(used.map((finger, index) => [finger, index + 1]));

  return fingers.map((finger, index) => {
    const fret = frets[index];
    if (fret === 'x' || fret === 0) return 0;
    return renumbered.get(finger) ?? 0;
  });
}

/** Turns absolute frets into a diagram window: base fret plus relative rows. */
function toDiagram(absoluteFrets) {
  const fretted = absoluteFrets.filter((f) => f !== 'x' && f > 0);
  const hasOpenString = absoluteFrets.some((f) => f === 0);
  const lowest = fretted.length > 0 ? Math.min(...fretted) : 1;
  const baseFret = hasOpenString || lowest <= 1 ? 1 : lowest;

  const frets = absoluteFrets.map((f) => {
    if (f === 'x') return 'x';
    if (f === 0) return 0;
    return f - baseFret + 1;
  });

  return { frets, baseFret };
}

const chords = [];

for (const root of ROOT_NAMES) {
  for (const type of CHORD_TYPES) {
    const override = OVERRIDES[`${root}|${type}`];

    const absolute = override
      ? override.frets
      : (() => {
          const anchor = ANCHOR_BY_ROOT[root];
          const r = rootFret(root, anchor);
          return SHAPES[type][anchor].frets.map((offset) =>
            offset === 'x' ? 'x' : r + offset,
          );
        })();

    const rawFingers = override
      ? override.fingers
      : SHAPES[type][ANCHOR_BY_ROOT[root]].fingers;

    const { frets, baseFret } = toDiagram(absolute);
    chords.push({
      root,
      type,
      frets,
      fingers: normalizeFingers(frets, rawFingers),
      baseFret,
    });
  }
}

const outputPath = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'src',
  'data',
  'chords.json',
);

writeFileSync(
  outputPath,
  JSON.stringify(
    chords.map(({ root, type, frets, fingers, baseFret }) => ({
      root,
      type,
      frets,
      fingers,
      baseFret,
    })),
    null,
    2,
  ) + '\n',
);

console.log(`Wrote ${chords.length} voicings to ${outputPath}`);
