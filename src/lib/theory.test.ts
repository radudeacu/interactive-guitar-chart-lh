import { describe, expect, it } from 'vitest';
import type { ChordType, ChordVoicing, Fret, RootName } from '../types/chord';
import {
  CHORD_FORMULAS,
  CHORD_TYPES,
  ROOT_NAMES,
  absoluteFret,
  chordName,
  isDiatonic,
  majorScalePitchClasses,
  midiToFrequency,
  noteNameForPitchClass,
  parseChordQuery,
  pitchClassesOf,
  rootPitchClass,
  soundedNotes,
} from './theory';

function voicing(
  root: RootName,
  type: ChordType,
  frets: Fret[],
  baseFret = 1,
): ChordVoicing {
  return { root, type, frets, fingers: [0, 0, 0, 0, 0, 0], baseFret };
}

const C_MAJOR = voicing('C', 'major', ['x', 3, 2, 0, 1, 0]);
const E_MAJOR = voicing('E', 'major', [0, 2, 2, 1, 0, 0]);

describe('constants', () => {
  it('defines twelve roots and twelve types', () => {
    expect(ROOT_NAMES).toHaveLength(12);
    expect(CHORD_TYPES).toHaveLength(12);
    expect(new Set(ROOT_NAMES).size).toBe(12);
    expect(new Set(CHORD_TYPES).size).toBe(12);
  });

  it('gives every type a formula containing a root degree', () => {
    for (const type of CHORD_TYPES) {
      const formula = CHORD_FORMULAS[type];
      expect(formula.length).toBeGreaterThanOrEqual(3);
      expect(formula.some((tone) => tone.degree === 1)).toBe(true);
    }
  });
});

describe('rootPitchClass', () => {
  it.each([
    ['C', 0],
    ['Db', 1],
    ['E', 4],
    ['F#', 6],
    ['Ab', 8],
    ['Bb', 10],
    ['B', 11],
  ] as const)('maps %s to %i', (root, expected) => {
    expect(rootPitchClass(root)).toBe(expected);
  });
});

describe('absoluteFret', () => {
  it('returns null for muted strings', () => {
    expect(absoluteFret('x', 1)).toBeNull();
    expect(absoluteFret('x', 5)).toBeNull();
  });

  it('treats 0 as an open string regardless of base fret', () => {
    expect(absoluteFret(0, 1)).toBe(0);
    expect(absoluteFret(0, 7)).toBe(0);
  });

  it('offsets fretted rows by the base fret', () => {
    expect(absoluteFret(1, 1)).toBe(1);
    expect(absoluteFret(1, 3)).toBe(3);
    expect(absoluteFret(3, 5)).toBe(7);
  });
});

describe('soundedNotes', () => {
  it('returns one note per unmuted string', () => {
    expect(soundedNotes(E_MAJOR).map((note) => note.midi)).toEqual([
      40, 47, 52, 56, 59, 64,
    ]);
  });

  it('drops muted strings', () => {
    const notes = soundedNotes(C_MAJOR);
    expect(notes).toHaveLength(5);
    expect(notes.map((note) => note.stringIndex)).toEqual([1, 2, 3, 4, 5]);
    expect(notes.map((note) => note.midi)).toEqual([48, 52, 55, 60, 64]);
  });

  it('applies the base fret to a movable shape', () => {
    // E-shape barre at the 3rd fret is a G major chord.
    const gBarre = voicing('G', 'major', [1, 3, 3, 2, 1, 1], 3);
    expect(soundedNotes(gBarre).map((note) => note.midi)).toEqual([
      43, 50, 55, 59, 62, 67,
    ]);
  });
});

describe('pitchClassesOf', () => {
  it('collapses octaves', () => {
    expect(pitchClassesOf(E_MAJOR)).toEqual(new Set([4, 11, 8]));
    expect(pitchClassesOf(C_MAJOR)).toEqual(new Set([0, 4, 7]));
  });
});

describe('midiToFrequency', () => {
  it('anchors A4 at 440Hz', () => {
    expect(midiToFrequency(69)).toBeCloseTo(440, 6);
  });

  it('converts the low E string', () => {
    expect(midiToFrequency(40)).toBeCloseTo(82.4069, 3);
  });

  it('doubles frequency each octave', () => {
    expect(midiToFrequency(81)).toBeCloseTo(880, 6);
  });
});

describe('noteNameForPitchClass', () => {
  it('spells accidentals by scale degree, not by chromatic default', () => {
    // The ♭5 of A diminished is E♭, never D♯.
    expect(noteNameForPitchClass(3, 'A', 'dim')).toBe('Eb');
    // The ♯5 of A♭ augmented is E natural.
    expect(noteNameForPitchClass(4, 'Ab', 'aug')).toBe('E');
  });

  it('uses sharps where the chord calls for them', () => {
    expect(noteNameForPitchClass(10, 'F#', 'major')).toBe('A#');
    expect(noteNameForPitchClass(6, 'F#', 'major')).toBe('F#');
  });

  it('names flat-root chord tones correctly', () => {
    expect(noteNameForPitchClass(5, 'Db', 'major')).toBe('F');
    expect(noteNameForPitchClass(8, 'Db', 'major')).toBe('Ab');
  });

  it('names the 4th of a sus chord and the 9th of a 9 chord', () => {
    expect(noteNameForPitchClass(5, 'C', 'sus4')).toBe('F');
    expect(noteNameForPitchClass(5, 'Eb', '9')).toBe('F');
  });

  it('names half-diminished tones', () => {
    expect(noteNameForPitchClass(5, 'B', 'm7b5')).toBe('F');
    expect(noteNameForPitchClass(9, 'B', 'm7b5')).toBe('A');
  });
});

describe('majorScalePitchClasses', () => {
  it('builds C major', () => {
    expect(majorScalePitchClasses('C')).toEqual(new Set([0, 2, 4, 5, 7, 9, 11]));
  });

  it('builds G major with F#', () => {
    expect(majorScalePitchClasses('G')).toEqual(new Set([7, 9, 11, 0, 2, 4, 6]));
  });
});

describe('isDiatonic', () => {
  it('accepts the I chord', () => {
    expect(isDiatonic(C_MAJOR, 'C')).toBe(true);
  });

  it('accepts the IV chord of another key', () => {
    expect(isDiatonic(C_MAJOR, 'G')).toBe(true);
  });

  it('rejects a chord with an out-of-key note', () => {
    expect(isDiatonic(E_MAJOR, 'C')).toBe(false);
  });
});

describe('chordName', () => {
  it('renders chart notation', () => {
    expect(chordName('C', 'major')).toBe('C');
    expect(chordName('Bb', 'm7')).toBe('Bbm7');
    expect(chordName('F#', 'dim')).toBe('F#°');
    expect(chordName('C', 'aug')).toBe('C+');
  });
});

describe('parseChordQuery', () => {
  it.each([
    ['Bbm7', 'Bb', 'm7'],
    ['F#dim', 'F#', 'dim'],
    ['Ab maj7', 'Ab', 'maj7'],
    ['C+', 'C', 'aug'],
    ['Cmin7', 'C', 'm7'],
    ['c', 'C', 'major'],
    ['  g7  ', 'G', '7'],
    ['Csus4', 'C', 'sus4'],
    ['Bhalf-dim', 'B', 'm7b5'],
  ] as const)('parses %s', (input, root, type) => {
    expect(parseChordQuery(input)).toEqual({ root, type });
  });

  it('maps enharmonic roots onto the chart spellings', () => {
    expect(parseChordQuery('C#m')).toEqual({ root: 'Db', type: 'minor' });
    expect(parseChordQuery('Gb9')).toEqual({ root: 'F#', type: '9' });
    expect(parseChordQuery('C♭')).toEqual({ root: 'B', type: 'major' });
  });

  it('distinguishes M7 from m7 by case', () => {
    expect(parseChordQuery('CM7')).toEqual({ root: 'C', type: 'maj7' });
    expect(parseChordQuery('Cm7')).toEqual({ root: 'C', type: 'm7' });
  });

  it('returns null for input that names no chord', () => {
    expect(parseChordQuery('')).toBeNull();
    expect(parseChordQuery('H')).toBeNull();
    expect(parseChordQuery('Cwobble')).toBeNull();
  });

  it('does not resolve inherited Object properties', () => {
    expect(parseChordQuery('Cconstructor')).toBeNull();
    expect(parseChordQuery('CtoString')).toBeNull();
  });
});
