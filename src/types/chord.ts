/** The twelve roots, spelled as on the source chart. */
export type RootName =
  | 'Ab'
  | 'A'
  | 'Bb'
  | 'B'
  | 'C'
  | 'Db'
  | 'D'
  | 'Eb'
  | 'E'
  | 'F'
  | 'F#'
  | 'G';

/** The twelve chord qualities. `dim` is the triad; `m7b5` is half-diminished. */
export type ChordType =
  | 'major'
  | 'minor'
  | '6'
  | '7'
  | '9'
  | 'm6'
  | 'm7'
  | 'maj7'
  | 'dim'
  | 'm7b5'
  | 'aug'
  | 'sus4';

/**
 * A fret value as it appears on the diagram: `'x'` for a string that is not
 * played, `0` for an open string, or `1`-`5` for a row in the diagram's
 * five-fret window. Rows are relative to `baseFret`, so a value of `1` means
 * fret 3 on a chord whose `baseFret` is 3.
 */
export type Fret = number | 'x';

/** A single canonical shape for one chord. Arrays are low-E string first. */
export interface ChordVoicing {
  readonly root: RootName;
  readonly type: ChordType;
  readonly frets: readonly Fret[];
  /** Fretting hand fingers, `1`-`4`. `0` for open and muted strings. */
  readonly fingers: readonly number[];
  /** The fret the diagram's first row represents. `1` for first position. */
  readonly baseFret: number;
}

export type PlaybackMode = 'strum-down' | 'strum-up' | 'block' | 'arpeggio';

export type Handedness = 'left' | 'right';

/** How much annotation a diagram renders. Grid cells use `compact`. */
export type DetailLevel = 'compact' | 'full';
