import type {
  ChordVoicing,
  DetailLevel,
  Handedness,
} from '../types/chord';
import {
  FRET_ROWS,
  STRING_COUNT,
  absoluteFret,
  mod12,
  noteNameForPitchClass,
  openStringMidi,
  rootPitchClass,
} from '../lib/theory';
import styles from './ChordDiagram.module.css';

interface Size {
  readonly stringGap: number;
  readonly fretGap: number;
  readonly dotRadius: number;
  readonly markerFont: number;
  readonly labelFont: number;
}

const SIZES: Record<DetailLevel, Size> = {
  compact: { stringGap: 12, fretGap: 15, dotRadius: 4.4, markerFont: 8, labelFont: 8 },
  full: { stringGap: 30, fretGap: 34, dotRadius: 11, markerFont: 15, labelFont: 14 },
};

export interface ChordDiagramProps {
  readonly voicing: ChordVoicing;
  readonly handedness: Handedness;
  readonly detail?: DetailLevel;
  /** Accessible description; omit when a parent element already names the chord. */
  readonly title?: string;
}

/**
 * Renders one chord as SVG. Pure: same props always produce the same picture,
 * and nothing here knows about audio or app state.
 */
export default function ChordDiagram({
  voicing,
  handedness,
  detail = 'compact',
  title,
}: ChordDiagramProps) {
  const size = SIZES[detail];
  const showAnnotations = detail === 'full';

  const boardWidth = size.stringGap * (STRING_COUNT - 1);
  const boardHeight = size.fretGap * FRET_ROWS;
  const padTop = size.markerFont + 5;
  const padX = size.dotRadius + size.labelFont + 4;
  const padBottom = showAnnotations ? size.labelFont + 6 : 3;

  const width = boardWidth + padX * 2;
  const height = padTop + boardHeight + padBottom;

  /**
   * Left-handed diagrams read high-E to low-E across the page, so the low E
   * string lands on the right. This flip is the only difference between the two
   * handednesses — there is no mirrored copy of the data.
   */
  const columnFor = (stringIndex: number) =>
    handedness === 'left' ? STRING_COUNT - 1 - stringIndex : stringIndex;

  const xFor = (stringIndex: number) => padX + columnFor(stringIndex) * size.stringGap;
  const yForRow = (row: number) => padTop + (row - 0.5) * size.fretGap;

  const rootPc = rootPitchClass(voicing.root);

  const isRootString = (stringIndex: number): boolean => {
    const fret = voicing.frets[stringIndex];
    if (fret === undefined) return false;
    const absolute = absoluteFret(fret, voicing.baseFret);
    if (absolute === null) return false;
    return mod12(openStringMidi(stringIndex) + absolute) === rootPc;
  };

  const noteNameFor = (stringIndex: number): string | null => {
    const fret = voicing.frets[stringIndex];
    if (fret === undefined) return null;
    const absolute = absoluteFret(fret, voicing.baseFret);
    if (absolute === null) return null;
    return noteNameForPitchClass(
      mod12(openStringMidi(stringIndex) + absolute),
      voicing.root,
      voicing.type,
    );
  };

  const barres = findBarres(voicing);

  return (
    <svg
      className={styles.svg}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={title}
      aria-hidden={title === undefined}
    >
      {/* Fret lines. Row 0 is the nut when the chord sits in first position. */}
      {Array.from({ length: FRET_ROWS + 1 }, (_, row) => (
        <line
          key={`fret-${row}`}
          className={row === 0 && voicing.baseFret === 1 ? styles.nut : styles.fret}
          x1={padX}
          x2={padX + boardWidth}
          y1={padTop + row * size.fretGap}
          y2={padTop + row * size.fretGap}
        />
      ))}

      {Array.from({ length: STRING_COUNT }, (_, column) => (
        <line
          key={`string-${column}`}
          className={styles.string}
          x1={padX + column * size.stringGap}
          x2={padX + column * size.stringGap}
          y1={padTop}
          y2={padTop + boardHeight}
        />
      ))}

      {voicing.baseFret !== 1 && (
        <text
          className={styles.baseFret}
          x={padX - size.dotRadius - 3}
          y={yForRow(1)}
          fontSize={size.labelFont}
        >
          {voicing.baseFret}
        </text>
      )}

      {barres.map((barre) => {
        const columns = barre.strings.map(columnFor);
        const from = Math.min(...columns);
        const to = Math.max(...columns);
        return (
          <rect
            key={`barre-${barre.fret}-${from}`}
            className={styles.barre}
            x={padX + from * size.stringGap - size.dotRadius}
            y={yForRow(barre.fret) - size.dotRadius}
            width={(to - from) * size.stringGap + size.dotRadius * 2}
            height={size.dotRadius * 2}
            rx={size.dotRadius}
          />
        );
      })}

      {voicing.frets.map((fret, stringIndex) => {
        const x = xFor(stringIndex);

        if (fret === 'x' || fret === 0) {
          return (
            <text
              key={`marker-${stringIndex}`}
              className={styles.marker}
              x={x}
              y={padTop - 4}
              fontSize={size.markerFont}
            >
              {fret === 'x' ? '×' : '○'}
            </text>
          );
        }

        const finger = voicing.fingers[stringIndex] ?? 0;

        return (
          <g key={`dot-${stringIndex}`}>
            <circle
              className={isRootString(stringIndex) ? styles.rootDot : styles.dot}
              cx={x}
              cy={yForRow(fret)}
              r={size.dotRadius}
            />
            {showAnnotations && finger > 0 && (
              <text
                className={styles.finger}
                x={x}
                y={yForRow(fret)}
                fontSize={size.dotRadius * 1.15}
              >
                {finger}
              </text>
            )}
          </g>
        );
      })}

      {showAnnotations &&
        voicing.frets.map((_, stringIndex) => {
          const name = noteNameFor(stringIndex);
          if (name === null) return null;

          return (
            <text
              key={`note-${stringIndex}`}
              className={
                isRootString(stringIndex)
                  ? `${styles.noteName} ${styles.rootNoteName}`
                  : styles.noteName
              }
              x={xFor(stringIndex)}
              y={padTop + boardHeight + size.labelFont}
              fontSize={size.labelFont}
            >
              {name}
            </text>
          );
        })}
    </svg>
  );
}

interface Barre {
  readonly fret: number;
  readonly strings: readonly number[];
}

/**
 * A finger number repeated across strings at the same fret is chart notation
 * for a barre, so it is drawn as a bar rather than separate dots.
 */
function findBarres(voicing: ChordVoicing): Barre[] {
  const groups = new Map<string, number[]>();

  voicing.frets.forEach((fret, stringIndex) => {
    if (fret === 'x' || fret === 0) return;
    const finger = voicing.fingers[stringIndex] ?? 0;
    if (finger === 0) return;

    const key = `${fret}|${finger}`;
    const existing = groups.get(key);
    if (existing) {
      existing.push(stringIndex);
    } else {
      groups.set(key, [stringIndex]);
    }
  });

  const barres: Barre[] = [];
  for (const [key, strings] of groups) {
    if (strings.length < 2) continue;
    const fret = Number(key.split('|')[0]);
    barres.push({ fret, strings });
  }

  return barres;
}
