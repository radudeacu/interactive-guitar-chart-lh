import { useId, useState } from 'react';
import type {
  ChordType,
  Handedness,
  PlaybackMode,
  RootName,
} from '../types/chord';
import {
  CHORD_TYPES,
  CHORD_TYPE_LABELS,
  ROOT_NAMES,
} from '../lib/theory';
import styles from './Toolbar.module.css';

export type ViewName = 'grid' | 'focus' | 'ear';

const VIEW_LABELS: Record<ViewName, string> = {
  grid: 'Chart',
  focus: 'Single chord',
  ear: 'Ear training',
};

const PLAYBACK_LABELS: Record<PlaybackMode, string> = {
  'strum-down': 'Strum down',
  'strum-up': 'Strum up',
  block: 'Block',
  arpeggio: 'Arpeggio',
};

export interface ToolbarProps {
  readonly view: ViewName;
  readonly onViewChange: (view: ViewName) => void;
  readonly handedness: Handedness;
  readonly onHandednessChange: (handedness: Handedness) => void;
  readonly playbackMode: PlaybackMode;
  readonly onPlaybackModeChange: (mode: PlaybackMode) => void;
  readonly highlightKey: RootName | null;
  readonly onHighlightKeyChange: (key: RootName | null) => void;
  readonly visibleTypes: readonly ChordType[];
  readonly onVisibleTypesChange: (types: readonly ChordType[]) => void;
  /** Returns false when the query names no chord, so the box can say so. */
  readonly onSearch: (query: string) => boolean;
}

export default function Toolbar({
  view,
  onViewChange,
  handedness,
  onHandednessChange,
  playbackMode,
  onPlaybackModeChange,
  highlightKey,
  onHighlightKeyChange,
  visibleTypes,
  onVisibleTypesChange,
  onSearch,
}: ToolbarProps) {
  const [query, setQuery] = useState('');
  const [notFound, setNotFound] = useState(false);
  const searchId = useId();
  const modeId = useId();
  const keyId = useId();

  const toggleType = (type: ChordType) => {
    const isOn = visibleTypes.includes(type);
    onVisibleTypesChange(
      isOn ? visibleTypes.filter((item) => item !== type) : [...visibleTypes, type],
    );
  };

  return (
    <div className={styles.toolbar}>
      <div className={styles.row}>
        <div className={styles.tabs} role="tablist" aria-label="View">
          {(Object.keys(VIEW_LABELS) as ViewName[]).map((name) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={view === name}
              className={view === name ? `${styles.tab} ${styles.activeTab}` : styles.tab}
              onClick={() => onViewChange(name)}
            >
              {VIEW_LABELS[name]}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={styles.toggle}
          aria-pressed={handedness === 'left'}
          onClick={() => onHandednessChange(handedness === 'left' ? 'right' : 'left')}
        >
          {handedness === 'left' ? 'Left-handed' : 'Right-handed'}
        </button>

        <label className={styles.field} htmlFor={modeId}>
          <span className={styles.label}>Playback</span>
          <select
            id={modeId}
            className={styles.select}
            value={playbackMode}
            onChange={(event) =>
              onPlaybackModeChange(event.target.value as PlaybackMode)
            }
          >
            {(Object.keys(PLAYBACK_LABELS) as PlaybackMode[]).map((mode) => (
              <option key={mode} value={mode}>
                {PLAYBACK_LABELS[mode]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {view === 'grid' && (
        <div className={styles.row}>
          <form
            className={styles.field}
            onSubmit={(event) => {
              event.preventDefault();
              setNotFound(!onSearch(query));
            }}
          >
            <label className={styles.label} htmlFor={searchId}>
              Search
            </label>
            <input
              id={searchId}
              className={styles.input}
              value={query}
              placeholder="Bbm7, F#dim, C+"
              onChange={(event) => {
                setQuery(event.target.value);
                setNotFound(false);
              }}
            />
            {notFound && (
              <span role="status" className={styles.error}>
                No such chord
              </span>
            )}
          </form>

          <label className={styles.field} htmlFor={keyId}>
            <span className={styles.label}>Key</span>
            <select
              id={keyId}
              className={styles.select}
              value={highlightKey ?? ''}
              onChange={(event) =>
                onHighlightKeyChange(
                  event.target.value === '' ? null : (event.target.value as RootName)
                )
              }
            >
              <option value="">None</option>
              {ROOT_NAMES.map((root) => (
                <option key={root} value={root}>
                  {root} major
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {view === 'grid' && (
        <div className={styles.filters} role="group" aria-label="Filter chord types">
          {CHORD_TYPES.map((type) => {
            const isOn = visibleTypes.includes(type);
            return (
              <button
                key={type}
                type="button"
                aria-pressed={isOn}
                className={isOn ? `${styles.filter} ${styles.filterOn}` : styles.filter}
                onClick={() => toggleType(type)}
              >
                {CHORD_TYPE_LABELS[type] || 'maj'}
              </button>
            );
          })}
          {visibleTypes.length < CHORD_TYPES.length && (
            <button
              type="button"
              className={styles.filter}
              onClick={() => onVisibleTypesChange(CHORD_TYPES)}
            >
              Show all
            </button>
          )}
        </div>
      )}
    </div>
  );
}
