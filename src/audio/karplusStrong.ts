/**
 * Karplus-Strong plucked string synthesis.
 *
 * Rendered into a plain Float32Array rather than wired up as a live DelayNode
 * feedback loop, for two reasons: it is a pure function that can be unit tested
 * without an AudioContext, and it avoids the delay-time quantisation error that
 * pushes high notes out of tune in the node-graph version.
 */

export interface PluckOptions {
  /** Seeds the noise burst so output is reproducible. */
  readonly seed: number;
  /** Per-sample feedback loss. Lower values damp the string faster. */
  readonly decay?: number;
  /** Seconds of audio to render. */
  readonly seconds?: number;
}

const DEFAULT_DECAY = 0.996;
const DEFAULT_SECONDS = 3;
const FADE_OUT_SAMPLES = 256;

/**
 * Small deterministic PRNG. `Math.random()` would make the output untestable
 * and the tone subtly different on every pluck.
 */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generatePluckSamples(
  frequency: number,
  sampleRate: number,
  options: PluckOptions,
): Float32Array {
  if (!Number.isFinite(frequency) || frequency <= 0) {
    throw new Error(`Invalid pluck frequency: ${frequency}`);
  }
  if (!Number.isFinite(sampleRate) || sampleRate <= 0) {
    throw new Error(`Invalid sample rate: ${sampleRate}`);
  }

  const decay = options.decay ?? DEFAULT_DECAY;
  const seconds = options.seconds ?? DEFAULT_SECONDS;

  // The delay line length sets the pitch: one lap round the buffer is one
  // period of the fundamental.
  const period = Math.max(2, Math.round(sampleRate / frequency));
  const random = mulberry32(options.seed);

  const delayLine = new Float32Array(period);
  for (let i = 0; i < period; i += 1) {
    delayLine[i] = random() * 2 - 1;
  }

  const length = Math.max(1, Math.round(sampleRate * seconds));
  const output = new Float32Array(length);

  let cursor = 0;
  for (let i = 0; i < length; i += 1) {
    const current = delayLine[cursor] ?? 0;
    const next = delayLine[(cursor + 1) % period] ?? 0;

    // Averaging neighbouring samples is a one-pole lowpass: high harmonics die
    // away faster than the fundamental, which is what makes it sound plucked.
    delayLine[cursor] = (current + next) * 0.5 * decay;
    output[i] = current;
    cursor = (cursor + 1) % period;
  }

  applyFadeOut(output);
  return output;
}

/** Silences the final samples so the buffer never ends mid-cycle with a click. */
function applyFadeOut(samples: Float32Array): void {
  const fadeLength = Math.min(FADE_OUT_SAMPLES, samples.length);
  const start = samples.length - fadeLength;

  for (let i = 0; i < fadeLength; i += 1) {
    // (i + 1) so the very last sample lands on exactly zero.
    const gain = 1 - (i + 1) / fadeLength;
    const index = start + i;
    samples[index] = (samples[index] ?? 0) * gain;
  }
}
