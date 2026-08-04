import type { ChordType, ChordVoicing, Handedness, RootName } from '../types/chord';
import { CHORD_TYPES, ROOT_NAMES, isDiatonic } from '../lib/theory';
import { findChord } from '../data/chords';
import ChordCell from './ChordCell';
import styles from './GridView.module.css';

export interface GridViewProps {
  readonly handedness: Handedness;
  readonly visibleTypes: readonly ChordType[];
  readonly highlightKey: RootName | null;
  readonly onPlay: (voicing: ChordVoicing) => void;
}

/** The whole chart: roots down the page, chord types across it. */
export default function GridView({
  handedness,
  visibleTypes,
  highlightKey,
  onPlay,
}: GridViewProps) {
  const types = visibleTypes.length > 0 ? visibleTypes : CHORD_TYPES;

  return (
    <div className={styles.scroller}>
      <div
        className={styles.grid}
        style={{ gridTemplateColumns: `repeat(${types.length}, auto)` }}
      >
        {ROOT_NAMES.map((root) =>
          types.map((type) => {
            const voicing = findChord(root, type);
            if (!voicing) return null;

            return (
              <ChordCell
                key={`${root}-${type}`}
                voicing={voicing}
                handedness={handedness}
                dimmed={highlightKey !== null && !isDiatonic(voicing, highlightKey)}
                onPlay={onPlay}
              />
            );
          }),
        )}
      </div>
    </div>
  );
}
