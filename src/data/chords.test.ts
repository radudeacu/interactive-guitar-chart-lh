import { describe, expect, it } from 'vitest';
import type { ChordType, RootName } from '../types/chord';
import {
  CHORD_FORMULAS,
  CHORD_TYPES,
  FRET_ROWS,
  ROOT_NAMES,
  chordName,
  mod12,
  pitchClassesOf,
  rootPitchClass,
  soundedNotes,
} from '../lib/theory';
import { CHORDS, findChord } from './chords';

/**
 * The dataset is the project's biggest correctness risk: a wrong fret is
 * invisible on a diagram and obvious the moment the chord is played. These
 * assertions are what stand between a typo and a chord that lies to the user.
 */

describe('dataset shape', () => {
  it('contains every root and type exactly once', () => {
    expect(CHORDS).toHaveLength(ROOT_NAMES.length * CHORD_TYPES.length);

    const seen = new Set<string>();
    for (const chord of CHORDS) {
      const key = `${chord.root}|${chord.type}`;
      expect(seen.has(key), `duplicate entry for ${key}`).toBe(false);
      seen.add(key);
    }

    for (const root of ROOT_NAMES) {
      for (const type of CHORD_TYPES) {
        expect(seen.has(`${root}|${type}`), `missing ${root} ${type}`).toBe(
          true,
        );
      }
    }
  });

  it('exposes a lookup for every combination', () => {
    for (const root of ROOT_NAMES) {
      for (const type of CHORD_TYPES) {
        expect(findChord(root, type)).toBeDefined();
      }
    }
  });
});

describe.each(CHORDS.map((chord) => [chordName(chord.root, chord.type), chord] as const))(
  '%s',
  (_label, chord) => {
    it('has six frets and six fingers', () => {
      expect(chord.frets).toHaveLength(6);
      expect(chord.fingers).toHaveLength(6);
    });

    it('uses fret values inside the diagram window', () => {
      for (const fret of chord.frets) {
        if (fret === 'x') continue;
        expect(Number.isInteger(fret)).toBe(true);
        expect(fret).toBeGreaterThanOrEqual(0);
        expect(fret).toBeLessThanOrEqual(FRET_ROWS);
      }
    });

    it('uses a sensible base fret', () => {
      expect(Number.isInteger(chord.baseFret)).toBe(true);
      expect(chord.baseFret).toBeGreaterThanOrEqual(1);
      expect(chord.baseFret).toBeLessThanOrEqual(12);
    });

    it('assigns a finger to every fretted string and none elsewhere', () => {
      chord.frets.forEach((fret, index) => {
        const finger = chord.fingers[index];
        expect(finger).toBeDefined();
        if (finger === undefined) return;

        if (fret === 'x' || fret === 0) {
          expect(finger, `string ${index} should have no finger`).toBe(0);
        } else {
          expect(finger, `string ${index} needs a finger`).toBeGreaterThanOrEqual(1);
          expect(finger).toBeLessThanOrEqual(4);
        }
      });
    });

    it('sounds at least three strings', () => {
      expect(soundedNotes(chord).length).toBeGreaterThanOrEqual(3);
    });

    it('sounds only notes belonging to the chord', () => {
      const root = rootPitchClass(chord.root);
      const allowed = new Set(
        CHORD_FORMULAS[chord.type].map((tone) => mod12(root + tone.semitones)),
      );

      for (const pitchClass of pitchClassesOf(chord)) {
        expect(
          allowed.has(pitchClass),
          `pitch class ${pitchClass} is not in ${chordName(chord.root, chord.type)}`,
        ).toBe(true);
      }
    });

    it('includes the tones that define its quality', () => {
      const root = rootPitchClass(chord.root);
      const present = pitchClassesOf(chord);
      const formula = CHORD_FORMULAS[chord.type];

      const requiredDegrees = formula
        .map((tone) => tone.degree)
        // The 5th is routinely dropped on guitar, and the root is droppable on
        // 9 chords where the bass covers it. Everything else must be audible.
        .filter((degree) => degree !== 5)
        .filter((degree) => !(degree === 1 && chord.type === '9'));

      for (const degree of requiredDegrees) {
        const tone = formula.find((candidate) => candidate.degree === degree);
        expect(tone).toBeDefined();
        if (tone === undefined) continue;

        expect(
          present.has(mod12(root + tone.semitones)),
          `${chordName(chord.root, chord.type)} is missing its degree-${degree} tone`,
        ).toBe(true);
      }
    });
  },
);

describe('spot checks against known open voicings', () => {
  const expectations: ReadonlyArray<readonly [RootName, ChordType, string]> = [
    ['E', 'major', '022100'],
    ['E', 'minor', '022000'],
    ['A', 'major', 'x02220'],
    ['A', 'minor', 'x02210'],
    ['C', 'major', 'x32010'],
    ['D', 'major', 'xx0232'],
    ['G', 'major', '320003'],
    ['D', 'm7', 'xx0211'],
    ['A', 'm7b5', 'x0101x'],
  ];

  it.each(expectations)('%s %s is %s', (root, type, expected) => {
    const chord = findChord(root, type);
    expect(chord).toBeDefined();
    if (!chord) return;
    expect(chord.baseFret).toBe(1);
    expect(chord.frets.join('')).toBe(expected);
  });
});
