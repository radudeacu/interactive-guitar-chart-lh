import { useCallback, useMemo, useRef, useState } from 'react';
import type {
  ChordType,
  ChordVoicing,
  Handedness,
  PlaybackMode,
  RootName,
} from './types/chord';
import { CHORD_TYPES, parseChordQuery } from './lib/theory';
import { ChordPlayer, isAudioSupported } from './audio/engine';
import { usePersistedState } from './hooks/usePersistedState';
import Toolbar, { type ViewName } from './components/Toolbar';
import GridView from './components/GridView';
import FocusView from './components/FocusView';
import EarTrainingView from './components/EarTrainingView';
import styles from './App.module.css';

const isHandedness = (value: unknown): value is Handedness =>
  value === 'left' || value === 'right';

const isPlaybackMode = (value: unknown): value is PlaybackMode =>
  value === 'strum-down' ||
  value === 'strum-up' ||
  value === 'block' ||
  value === 'arpeggio';

export default function App() {
  const [handedness, setHandedness] = usePersistedState<Handedness>(
    'handedness',
    'left',
    isHandedness,
  );
  const [playbackMode, setPlaybackMode] = usePersistedState<PlaybackMode>(
    'playbackMode',
    'strum-down',
    isPlaybackMode,
  );

  const [view, setView] = useState<ViewName>('grid');
  const [visibleTypes, setVisibleTypes] =
    useState<readonly ChordType[]>(CHORD_TYPES);
  const [highlightKey, setHighlightKey] = useState<RootName | null>(null);
  const [focusRoot, setFocusRoot] = useState<RootName>('C');
  const [focusType, setFocusType] = useState<ChordType>('major');

  // One player for the app's lifetime; it owns the AudioContext and the buffer
  // cache, so recreating it per render would throw both away.
  const playerRef = useRef<ChordPlayer | null>(null);
  const audioSupported = useMemo(() => isAudioSupported(), []);

  // Read through a ref so `play` stays referentially stable across the 144
  // grid buttons even as the playback mode changes.
  const playbackModeRef = useRef(playbackMode);
  playbackModeRef.current = playbackMode;

  const play = useCallback((voicing: ChordVoicing) => {
    playerRef.current ??= new ChordPlayer();
    playerRef.current.play(voicing, playbackModeRef.current);
  }, []);

  const handleSearch = useCallback((query: string): boolean => {
    const parsed = parseChordQuery(query);
    if (!parsed) return false;

    setFocusRoot(parsed.root);
    setFocusType(parsed.type);
    setView('focus');
    return true;
  }, []);

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <h1 className={styles.title}>Left-Handed Guitar Chord Chart</h1>
        <p className={styles.subtitle}>
          144 chords. Click any diagram to hear it.
        </p>
      </header>

      <Toolbar
        view={view}
        onViewChange={setView}
        handedness={handedness}
        onHandednessChange={setHandedness}
        playbackMode={playbackMode}
        onPlaybackModeChange={setPlaybackMode}
        highlightKey={highlightKey}
        onHighlightKeyChange={setHighlightKey}
        visibleTypes={visibleTypes}
        onVisibleTypesChange={setVisibleTypes}
        onSearch={handleSearch}
      />

      {!audioSupported && (
        <p className={styles.notice} role="status">
          This browser has no Web Audio support, so chords cannot be played. The
          diagrams still work.
        </p>
      )}

      <main className={styles.main}>
        {view === 'grid' && (
          <GridView
            handedness={handedness}
            visibleTypes={visibleTypes}
            highlightKey={highlightKey}
            onPlay={play}
          />
        )}

        {view === 'focus' && (
          <FocusView
            root={focusRoot}
            type={focusType}
            handedness={handedness}
            onRootChange={setFocusRoot}
            onTypeChange={setFocusType}
            onPlay={play}
          />
        )}

        {view === 'ear' && (
          <EarTrainingView handedness={handedness} onPlay={play} />
        )}
      </main>
    </div>
  );
}
