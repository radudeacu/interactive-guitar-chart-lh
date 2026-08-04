import type { ChordVoicing, PlaybackMode } from '../types/chord';
import { midiToFrequency, soundedNotes } from '../lib/theory';
import { generatePluckSamples } from './karplusStrong';

/** Seconds between consecutive strings for each playback mode. */
const STEP_SECONDS: Record<PlaybackMode, number> = {
  'strum-down': 0.035,
  'strum-up': 0.035,
  block: 0,
  arpeggio: 0.25,
};

const NOTE_SECONDS = 3;
const MASTER_LEVEL = 0.22;
/** Long enough to avoid a click, short enough not to smear into the new chord. */
const CUTOFF_SECONDS = 0.03;

type AudioContextConstructor = new () => AudioContext;

function getAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof globalThis === 'undefined') return null;

  // `webkitAudioContext` is still the only constructor on older iOS Safari.
  const candidate = globalThis as typeof globalThis & {
    AudioContext?: AudioContextConstructor;
    webkitAudioContext?: AudioContextConstructor;
  };

  return candidate.AudioContext ?? candidate.webkitAudioContext ?? null;
}

export function isAudioSupported(): boolean {
  return getAudioContextConstructor() !== null;
}

/**
 * Plays chord voicings through synthesized plucked strings.
 *
 * The AudioContext is built on the first call to `play`, not on construction,
 * because browsers refuse to start audio outside a user gesture.
 */
export class ChordPlayer {
  private context: AudioContext | null = null;
  private readonly buffers = new Map<number, AudioBuffer>();
  private activeGain: GainNode | null = null;

  play(voicing: ChordVoicing, mode: PlaybackMode): void {
    const context = this.ensureContext();
    if (!context) return;

    // A context created before a gesture starts suspended; resuming is a no-op
    // when it is already running.
    void context.resume();

    this.fadeOutActive(context);

    const master = context.createGain();
    master.gain.setValueAtTime(MASTER_LEVEL, context.currentTime);
    master.connect(context.destination);
    this.activeGain = master;

    const notes = soundedNotes(voicing);
    const ordered = mode === 'strum-up' ? [...notes].reverse() : notes;
    const step = STEP_SECONDS[mode];
    const startTime = context.currentTime;

    ordered.forEach((note, position) => {
      const source = context.createBufferSource();
      source.buffer = this.bufferFor(context, note.midi);
      source.connect(master);
      source.start(startTime + position * step);
    });
  }

  /** Silences whatever is ringing, e.g. when leaving ear-training mode. */
  stop(): void {
    if (this.context) this.fadeOutActive(this.context);
  }

  private ensureContext(): AudioContext | null {
    if (this.context) return this.context;

    const Constructor = getAudioContextConstructor();
    if (!Constructor) return null;

    this.context = new Constructor();
    return this.context;
  }

  /**
   * Ramps the previous chord down instead of stopping its sources outright —
   * cutting a buffer mid-cycle produces an audible click.
   */
  private fadeOutActive(context: AudioContext): void {
    const gain = this.activeGain;
    if (!gain) return;

    const now = context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + CUTOFF_SECONDS);

    this.activeGain = null;
    window.setTimeout(() => gain.disconnect(), CUTOFF_SECONDS * 1000 + 50);
  }

  /**
   * Buffers are cached per MIDI note. The dataset only reaches a few dozen
   * distinct pitches, so every note after the first play is instant.
   */
  private bufferFor(context: AudioContext, midi: number): AudioBuffer {
    const cached = this.buffers.get(midi);
    if (cached) return cached;

    const samples = generatePluckSamples(
      midiToFrequency(midi),
      context.sampleRate,
      { seed: midi, seconds: NOTE_SECONDS },
    );

    const buffer = context.createBuffer(1, samples.length, context.sampleRate);
    // `set` rather than `copyToChannel`: it sidesteps the ArrayBuffer-vs-
    // SharedArrayBuffer generic on Float32Array and does the same job.
    buffer.getChannelData(0).set(samples);
    this.buffers.set(midi, buffer);

    return buffer;
  }
}
