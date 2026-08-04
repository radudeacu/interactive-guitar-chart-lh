import type { ChordVoicing, DetailLevel, Handedness } from '../types/chord';
import { chordName } from '../lib/theory';
import ChordDiagram from './ChordDiagram';
import styles from './ChordCell.module.css';

export interface ChordCellProps {
  readonly voicing: ChordVoicing;
  readonly handedness: Handedness;
  readonly detail?: DetailLevel;
  readonly dimmed?: boolean;
  readonly onPlay: (voicing: ChordVoicing) => void;
}

/**
 * A playable chord in the grid. Built on a real `<button>` so focus order,
 * Enter/Space and screen-reader semantics come from the platform.
 */
export default function ChordCell({
  voicing,
  handedness,
  detail = 'compact',
  dimmed = false,
  onPlay,
}: ChordCellProps) {
  const name = chordName(voicing.root, voicing.type);

  return (
    <button
      type="button"
      className={dimmed ? `${styles.cell} ${styles.dimmed}` : styles.cell}
      onClick={() => onPlay(voicing)}
      aria-label={`Play ${name}`}
    >
      <span className={styles.name}>{name}</span>
      <ChordDiagram voicing={voicing} handedness={handedness} detail={detail} />
    </button>
  );
}
