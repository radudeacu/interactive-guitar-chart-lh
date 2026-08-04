import type { ChordType, ChordVoicing, Fret, RootName } from '../types/chord';

/** Standard tuning EADGBE as MIDI note numbers, low-E string first. */
export const STANDARD_TUNING: readonly number[] = [40, 45, 50, 55, 59, 64];

export const STRING_COUNT = 6;

/** Fret rows drawn in a diagram window. */
export const FRET_ROWS = 5;

export const ROOT_NAMES: readonly RootName[] = [
  'Ab',
  'A',
  'Bb',
  'B',
  'C',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'G',
];

export const CHORD_TYPES: readonly ChordType[] = [
  'major',
  'minor',
  '6',
  '7',
  '9',
  'm6',
  'm7',
  'maj7',
  'dim',
  'm7b5',
  'aug',
  'sus4',
];

/** Display labels for each chord type, in the chart's notation. */
export const CHORD_TYPE_LABELS: Record<ChordType, string> = {
  major: '',
  minor: 'm',
  '6': '6',
  '7': '7',
  '9': '9',
  m6: 'm6',
  m7: 'm7',
  maj7: 'maj7',
  dim: '°',
  m7b5: 'm7♭5',
  aug: '+',
  sus4: 'sus4',
};

/**
 * One tone of a chord. `degree` is the scale degree the tone spells (3 for a
 * third, whether major or minor), which is what makes correct note naming
 * possible — an A diminished chord's ♭5 is E♭, not D♯.
 */
export interface ChordTone {
  readonly semitones: number;
  readonly degree: number;
}

export const CHORD_FORMULAS: Record<ChordType, readonly ChordTone[]> = {
  major: [
    { semitones: 0, degree: 1 },
    { semitones: 4, degree: 3 },
    { semitones: 7, degree: 5 },
  ],
  minor: [
    { semitones: 0, degree: 1 },
    { semitones: 3, degree: 3 },
    { semitones: 7, degree: 5 },
  ],
  '6': [
    { semitones: 0, degree: 1 },
    { semitones: 4, degree: 3 },
    { semitones: 7, degree: 5 },
    { semitones: 9, degree: 6 },
  ],
  '7': [
    { semitones: 0, degree: 1 },
    { semitones: 4, degree: 3 },
    { semitones: 7, degree: 5 },
    { semitones: 10, degree: 7 },
  ],
  '9': [
    { semitones: 0, degree: 1 },
    { semitones: 4, degree: 3 },
    { semitones: 7, degree: 5 },
    { semitones: 10, degree: 7 },
    { semitones: 14, degree: 9 },
  ],
  m6: [
    { semitones: 0, degree: 1 },
    { semitones: 3, degree: 3 },
    { semitones: 7, degree: 5 },
    { semitones: 9, degree: 6 },
  ],
  m7: [
    { semitones: 0, degree: 1 },
    { semitones: 3, degree: 3 },
    { semitones: 7, degree: 5 },
    { semitones: 10, degree: 7 },
  ],
  maj7: [
    { semitones: 0, degree: 1 },
    { semitones: 4, degree: 3 },
    { semitones: 7, degree: 5 },
    { semitones: 11, degree: 7 },
  ],
  dim: [
    { semitones: 0, degree: 1 },
    { semitones: 3, degree: 3 },
    { semitones: 6, degree: 5 },
  ],
  m7b5: [
    { semitones: 0, degree: 1 },
    { semitones: 3, degree: 3 },
    { semitones: 6, degree: 5 },
    { semitones: 10, degree: 7 },
  ],
  aug: [
    { semitones: 0, degree: 1 },
    { semitones: 4, degree: 3 },
    { semitones: 8, degree: 5 },
  ],
  sus4: [
    { semitones: 0, degree: 1 },
    { semitones: 5, degree: 4 },
    { semitones: 7, degree: 5 },
  ],
};

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;

const LETTER_PITCH_CLASS: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

/** How many letter names above the root each scale degree sits. */
const DEGREE_LETTER_STEPS: Record<number, number> = {
  1: 0,
  3: 2,
  4: 3,
  5: 4,
  6: 5,
  7: 6,
  9: 1,
};

const MAJOR_SCALE_STEPS: readonly number[] = [0, 2, 4, 5, 7, 9, 11];

export function mod12(value: number): number {
  return ((value % 12) + 12) % 12;
}

function accidentalOffset(accidental: string): number {
  if (accidental === 'b') return -1;
  if (accidental === '#') return 1;
  return 0;
}

/** Splits a note name such as `Eb` into its letter and pitch class. */
function parseNoteName(name: string): { letter: string; pitchClass: number } {
  const letter = name.charAt(0).toUpperCase();
  const natural = LETTER_PITCH_CLASS[letter];
  if (natural === undefined) {
    throw new Error(`Invalid note letter in "${name}"`);
  }
  return {
    letter,
    pitchClass: mod12(natural + accidentalOffset(name.slice(1))),
  };
}

export function rootPitchClass(root: RootName): number {
  return parseNoteName(root).pitchClass;
}

/** MIDI note of an open string. Throws rather than returning a wrong pitch. */
export function openStringMidi(stringIndex: number): number {
  const midi = STANDARD_TUNING[stringIndex];
  if (midi === undefined) {
    throw new Error(`Invalid string index ${stringIndex}`);
  }
  return midi;
}

/**
 * Converts a diagram fret row to an absolute fret number, or `null` when the
 * string is muted. Row `0` is an open string; rows `1`+ are offset by
 * `baseFret`, so row 1 of a `baseFret: 3` chord is fret 3.
 */
export function absoluteFret(fret: Fret, baseFret: number): number | null {
  if (fret === 'x') return null;
  if (fret === 0) return 0;
  return baseFret - 1 + fret;
}

export interface SoundedNote {
  readonly stringIndex: number;
  readonly midi: number;
}

/** The notes a voicing actually sounds, low string first. Muted strings drop out. */
export function soundedNotes(voicing: ChordVoicing): SoundedNote[] {
  const notes: SoundedNote[] = [];
  voicing.frets.forEach((fret, stringIndex) => {
    const absolute = absoluteFret(fret, voicing.baseFret);
    if (absolute === null) return;
    notes.push({ stringIndex, midi: openStringMidi(stringIndex) + absolute });
  });
  return notes;
}

export function pitchClassesOf(voicing: ChordVoicing): Set<number> {
  return new Set(soundedNotes(voicing).map((note) => mod12(note.midi)));
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Names a pitch class in the context of a chord, spelling it by scale degree so
 * accidentals read the way a musician expects.
 */
export function noteNameForPitchClass(
  pitchClass: number,
  root: RootName,
  type: ChordType,
): string {
  const { letter, pitchClass: rootPc } = parseNoteName(root);
  const rootLetterIndex = LETTERS.indexOf(letter as (typeof LETTERS)[number]);
  const target = mod12(pitchClass);

  const tone = CHORD_FORMULAS[type].find(
    (candidate) => mod12(rootPc + candidate.semitones) === target,
  );

  if (tone === undefined) {
    // Defensive only: validated voicings never sound a note outside the chord.
    return CHROMATIC_SHARP[target] ?? '?';
  }

  const steps = DEGREE_LETTER_STEPS[tone.degree];
  if (steps === undefined) {
    throw new Error(`No letter mapping for degree ${tone.degree}`);
  }

  const targetLetter = LETTERS[(rootLetterIndex + steps) % LETTERS.length];
  if (targetLetter === undefined) {
    throw new Error(`Could not resolve letter for degree ${tone.degree}`);
  }

  const naturalPc = LETTER_PITCH_CLASS[targetLetter];
  if (naturalPc === undefined) {
    throw new Error(`Unknown letter ${targetLetter}`);
  }

  let alteration = target - naturalPc;
  if (alteration > 6) alteration -= 12;
  if (alteration < -6) alteration += 12;

  if (alteration === 0) return targetLetter;
  if (alteration > 0) return targetLetter + '#'.repeat(alteration);
  return targetLetter + 'b'.repeat(-alteration);
}

const CHROMATIC_SHARP: readonly string[] = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
];

export function majorScalePitchClasses(key: RootName): Set<number> {
  const tonic = rootPitchClass(key);
  return new Set(MAJOR_SCALE_STEPS.map((step) => mod12(tonic + step)));
}

/** True when every note the voicing sounds belongs to the key's major scale. */
export function isDiatonic(voicing: ChordVoicing, key: RootName): boolean {
  const scale = majorScalePitchClasses(key);
  for (const pitchClass of pitchClassesOf(voicing)) {
    if (!scale.has(pitchClass)) return false;
  }
  return true;
}

/** Human-readable chord name, e.g. `Bbm7`. */
export function chordName(root: RootName, type: ChordType): string {
  return `${root}${CHORD_TYPE_LABELS[type]}`;
}

// Maps rather than object literals so that a query like "Cconstructor" cannot
// resolve to an inherited Object property.
const ENHARMONIC_ROOTS = new Map<string, RootName>([
  ['C', 'C'],
  ['B#', 'C'],
  ['C#', 'Db'],
  ['Db', 'Db'],
  ['D', 'D'],
  ['D#', 'Eb'],
  ['Eb', 'Eb'],
  ['E', 'E'],
  ['Fb', 'E'],
  ['E#', 'F'],
  ['F', 'F'],
  ['F#', 'F#'],
  ['Gb', 'F#'],
  ['G', 'G'],
  ['G#', 'Ab'],
  ['Ab', 'Ab'],
  ['A', 'A'],
  ['A#', 'Bb'],
  ['Bb', 'Bb'],
  ['B', 'B'],
  ['Cb', 'B'],
]);

// Keys are compared after lowercasing, so every key here must be lowercase.
// Note `δ`: the maj7 delta symbol lowercases away from `Δ`.
const TYPE_ALIASES = new Map<string, ChordType>([
  ['', 'major'],
  ['maj', 'major'],
  ['major', 'major'],
  ['ma', 'major'],
  ['m', 'minor'],
  ['min', 'minor'],
  ['minor', 'minor'],
  ['-', 'minor'],
  ['6', '6'],
  ['maj6', '6'],
  ['major6', '6'],
  ['7', '7'],
  ['dom', '7'],
  ['dom7', '7'],
  ['9', '9'],
  ['dom9', '9'],
  ['m6', 'm6'],
  ['min6', 'm6'],
  ['minor6', 'm6'],
  ['-6', 'm6'],
  ['m7', 'm7'],
  ['min7', 'm7'],
  ['minor7', 'm7'],
  ['-7', 'm7'],
  ['maj7', 'maj7'],
  ['ma7', 'maj7'],
  ['major7', 'maj7'],
  ['δ', 'maj7'],
  ['dim', 'dim'],
  ['diminished', 'dim'],
  ['°', 'dim'],
  ['o', 'dim'],
  ['m7b5', 'm7b5'],
  ['min7b5', 'm7b5'],
  ['minor7b5', 'm7b5'],
  ['-7b5', 'm7b5'],
  ['halfdim', 'm7b5'],
  ['half-dim', 'm7b5'],
  ['halfdiminished', 'm7b5'],
  ['half-diminished', 'm7b5'],
  ['ø', 'm7b5'],
  ['aug', 'aug'],
  ['augmented', 'aug'],
  ['+', 'aug'],
  ['#5', 'aug'],
  ['sus', 'sus4'],
  ['sus4', 'sus4'],
  ['suspended4', 'sus4'],
  ['4', 'sus4'],
]);

// Resolved before the rest is lowercased, because `M7` (major 7th) and `m7`
// (minor 7th) are different chords distinguished only by case.
const UPPERCASE_ONLY_ALIASES = new Map<string, ChordType>([
  ['M', 'major'],
  ['M6', '6'],
  ['M7', 'maj7'],
]);

export interface ParsedChord {
  readonly root: RootName;
  readonly type: ChordType;
}

/**
 * Parses shorthand such as `Bbm7`, `F#dim`, `Ab maj7` or `C+` into a root and
 * type. Returns `null` when the input names no chord in the dataset.
 *
 * Case matters in exactly one place: bare `M` means major and `m` means minor,
 * so the uppercase forms are resolved before the rest is lowercased.
 */
export function parseChordQuery(input: string): ParsedChord | null {
  const cleaned = input.trim().replace(/♭/g, 'b').replace(/♯/g, '#');
  const match = /^([A-Ga-g])\s*([b#]?)/.exec(cleaned);
  if (!match) return null;

  const [, letter = '', accidental = ''] = match;
  const rootKey = letter.toUpperCase() + accidental;
  const root = ENHARMONIC_ROOTS.get(rootKey);
  if (root === undefined) return null;

  const rest = cleaned.slice(match[0].length).trim();

  const uppercaseMatch = UPPERCASE_ONLY_ALIASES.get(rest);
  if (uppercaseMatch !== undefined) {
    return { root, type: uppercaseMatch };
  }

  const normalized = rest.toLowerCase().replace(/[\s_]/g, '');
  const type = TYPE_ALIASES.get(normalized);
  if (type === undefined) return null;

  return { root, type };
}
