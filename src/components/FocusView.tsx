import type { ChordType, ChordVoicing, Handedness, RootName } from '../types/chord';
import {
  CHORD_TYPES,
  CHORD_TYPE_LABELS,
  ROOT_NAMES,
  chordName,
} from '../lib/theory';
import { findChord } from '../data/chords';
import ChordDiagram from './ChordDiagram';
import styles from './FocusView.module.css';

export interface FocusViewProps {
  readonly root: RootName;
  readonly type: ChordType;
  readonly handedness: Handedness;
  readonly onRootChange: (root: RootName) => void;
  readonly onTypeChange: (type: ChordType) => void;
  readonly onPlay: (voicing: ChordVoicing) => void;
}

/** One chord, large, with every annotation the diagram can render. */
export default function FocusView({
  root,
  type,
  handedness,
  onRootChange,
  onTypeChange,
  onPlay,
}: FocusViewProps) {
  const voicing = findChord(root, type);
  const name = chordName(root, type);

  return (
    <div className={styles.wrapper}>
      <div className={styles.selectors}>
        <div className={styles.group} role="group" aria-label="Root note">
          {ROOT_NAMES.map((candidate) => (
            <button
              key={candidate}
              type="button"
              className={candidate === root ? `${styles.chip} ${styles.active}` : styles.chip}
              aria-pressed={candidate === root}
              onClick={() => onRootChange(candidate)}
            >
              {candidate}
            </button>
          ))}
        </div>

        <div className={styles.group} role="group" aria-label="Chord type">
          {CHORD_TYPES.map((candidate) => (
            <button
              key={candidate}
              type="button"
              className={candidate === type ? `${styles.chip} ${styles.active}` : styles.chip}
              aria-pressed={candidate === type}
              onClick={() => onTypeChange(candidate)}
            >
              {CHORD_TYPE_LABELS[candidate] || 'maj'}
            </button>
          ))}
        </div>
      </div>

      {voicing ? (
        <div className={styles.chord}>
          <h2 className={styles.name}>{name}</h2>
          <ChordDiagram voicing={voicing} handedness={handedness} detail="full" />
          <button
            type="button"
            className={styles.play}
            onClick={() => onPlay(voicing)}
          >
            Play {name}
          </button>
        </div>
      ) : (
        <p className={styles.missing}>No voicing found for {name}.</p>
      )}
    </div>
  );
}
