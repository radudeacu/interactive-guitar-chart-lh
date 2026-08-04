import { useCallback, useEffect, useState } from 'react';
import type { ChordType, ChordVoicing, Handedness } from '../types/chord';
import { CHORD_TYPES, CHORD_TYPE_LABELS, ROOT_NAMES, chordName } from '../lib/theory';
import { findChord } from '../data/chords';
import ChordDiagram from './ChordDiagram';
import styles from './EarTrainingView.module.css';

type Difficulty = 'basic' | 'all';

/** Twelve types is a punishing pool cold, so Basic narrows it to the staples. */
const POOLS: Record<Difficulty, readonly ChordType[]> = {
  basic: ['major', 'minor', '7', 'maj7', 'm7'],
  all: CHORD_TYPES,
};

const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  basic: 'Basic (5 types)',
  all: 'All (12 types)',
};

function pickChord(difficulty: Difficulty): ChordVoicing | undefined {
  const pool = POOLS[difficulty];
  const root = ROOT_NAMES[Math.floor(Math.random() * ROOT_NAMES.length)];
  const type = pool[Math.floor(Math.random() * pool.length)];
  if (root === undefined || type === undefined) return undefined;
  return findChord(root, type);
}

export interface EarTrainingViewProps {
  readonly handedness: Handedness;
  readonly onPlay: (voicing: ChordVoicing) => void;
}

export default function EarTrainingView({
  handedness,
  onPlay,
}: EarTrainingViewProps) {
  const [difficulty, setDifficulty] = useState<Difficulty>('basic');
  const [target, setTarget] = useState<ChordVoicing | undefined>(() =>
    pickChord('basic'),
  );
  const [guess, setGuess] = useState<ChordType | null>(null);
  const [score, setScore] = useState({ correct: 0, attempted: 0 });

  const nextRound = useCallback(
    (level: Difficulty) => {
      setGuess(null);
      setTarget(pickChord(level));
    },
    [],
  );

  // Changing difficulty mid-quiz would otherwise leave a chord on screen that
  // is not in the new guess pool.
  useEffect(() => {
    nextRound(difficulty);
  }, [difficulty, nextRound]);

  if (!target) {
    return <p className={styles.wrapper}>Could not load a chord to test.</p>;
  }

  const answered = guess !== null;
  const isCorrect = guess === target.type;

  const submit = (type: ChordType) => {
    if (answered) return;
    setGuess(type);
    setScore((current) => ({
      correct: current.correct + (type === target.type ? 1 : 0),
      attempted: current.attempted + 1,
    }));
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <div className={styles.group} role="group" aria-label="Difficulty">
          {(Object.keys(POOLS) as Difficulty[]).map((level) => (
            <button
              key={level}
              type="button"
              aria-pressed={difficulty === level}
              className={
                difficulty === level ? `${styles.chip} ${styles.active}` : styles.chip
              }
              onClick={() => setDifficulty(level)}
            >
              {DIFFICULTY_LABELS[level]}
            </button>
          ))}
        </div>

        <p className={styles.score} role="status">
          {score.correct} / {score.attempted} correct
        </p>
      </div>

      <p className={styles.prompt}>
        Root is <strong>{target.root}</strong> — what kind of chord is it?
      </p>

      <button type="button" className={styles.play} onClick={() => onPlay(target)}>
        {answered ? 'Play again' : 'Play chord'}
      </button>

      <div className={styles.group} role="group" aria-label="Your answer">
        {POOLS[difficulty].map((type) => (
          <button
            key={type}
            type="button"
            disabled={answered}
            className={answerClass(type, target.type, guess)}
            onClick={() => submit(type)}
          >
            {CHORD_TYPE_LABELS[type] || 'maj'}
          </button>
        ))}
      </div>

      {answered && (
        <div className={styles.reveal}>
          <p className={isCorrect ? styles.correct : styles.incorrect} role="status">
            {isCorrect
              ? `Correct — ${chordName(target.root, target.type)}`
              : `Not quite — that was ${chordName(target.root, target.type)}`}
          </p>
          <ChordDiagram voicing={target} handedness={handedness} detail="full" />
          <button
            type="button"
            className={styles.play}
            onClick={() => nextRound(difficulty)}
          >
            Next chord
          </button>
        </div>
      )}
    </div>
  );
}

function answerClass(
  type: ChordType,
  actual: ChordType,
  guess: ChordType | null,
): string | undefined {
  if (guess === null) return styles.chip;
  if (type === actual) return `${styles.chip} ${styles.right}`;
  if (type === guess) return `${styles.chip} ${styles.wrong}`;
  return styles.chip;
}
