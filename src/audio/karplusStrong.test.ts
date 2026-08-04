import { describe, expect, it } from 'vitest';
import { generatePluckSamples } from './karplusStrong';

const SAMPLE_RATE = 44100;

function rms(samples: Float32Array, from: number, to: number): number {
  let sum = 0;
  for (let i = from; i < to; i += 1) {
    const value = samples[i] ?? 0;
    sum += value * value;
  }
  return Math.sqrt(sum / Math.max(1, to - from));
}

/** Lag in samples with the strongest self-similarity — the detected period. */
function dominantPeriod(
  samples: Float32Array,
  minLag: number,
  maxLag: number,
): number {
  const windowStart = Math.floor(samples.length * 0.1);
  const windowLength = 8192;
  let bestLag = minLag;
  let bestScore = -Infinity;

  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let score = 0;
    for (let i = 0; i < windowLength; i += 1) {
      score += (samples[windowStart + i] ?? 0) * (samples[windowStart + i + lag] ?? 0);
    }
    if (score > bestScore) {
      bestScore = score;
      bestLag = lag;
    }
  }

  return bestLag;
}

describe('generatePluckSamples', () => {
  it('renders the requested duration', () => {
    const samples = generatePluckSamples(220, SAMPLE_RATE, { seed: 1, seconds: 2 });
    expect(samples).toHaveLength(SAMPLE_RATE * 2);
  });

  it('produces only finite samples within range', () => {
    const samples = generatePluckSamples(82.41, SAMPLE_RATE, { seed: 7 });

    let peak = 0;
    let allFinite = true;
    for (let i = 0; i < samples.length; i += 1) {
      const value = samples[i] ?? 0;
      if (!Number.isFinite(value)) allFinite = false;
      peak = Math.max(peak, Math.abs(value));
    }

    expect(allFinite).toBe(true);
    expect(peak).toBeLessThanOrEqual(1);
    expect(peak).toBeGreaterThan(0.1);
  });

  it('decays over time', () => {
    const samples = generatePluckSamples(220, SAMPLE_RATE, { seed: 3 });
    const quarter = Math.floor(samples.length / 4);
    const early = rms(samples, 0, quarter);
    const late = rms(samples, samples.length - quarter, samples.length);

    expect(early).toBeGreaterThan(0);
    expect(late).toBeLessThan(early);
  });

  it('ends in silence so buffers do not click', () => {
    const samples = generatePluckSamples(220, SAMPLE_RATE, { seed: 4 });
    expect(samples[samples.length - 1]).toBe(0);
  });

  it.each([82.41, 146.83, 220, 440])(
    'oscillates at roughly %fHz',
    (frequency) => {
      const samples = generatePluckSamples(frequency, SAMPLE_RATE, { seed: 11 });
      const expectedPeriod = Math.round(SAMPLE_RATE / frequency);
      const detected = dominantPeriod(
        samples,
        Math.floor(expectedPeriod * 0.8),
        Math.ceil(expectedPeriod * 1.2),
      );

      expect(Math.abs(detected - expectedPeriod)).toBeLessThanOrEqual(1);
    },
  );

  it('is deterministic for a given seed', () => {
    const a = generatePluckSamples(220, SAMPLE_RATE, { seed: 42, seconds: 0.5 });
    const b = generatePluckSamples(220, SAMPLE_RATE, { seed: 42, seconds: 0.5 });
    expect(Array.from(a)).toEqual(Array.from(b));
  });

  it('varies with the seed', () => {
    const a = generatePluckSamples(220, SAMPLE_RATE, { seed: 1, seconds: 0.5 });
    const b = generatePluckSamples(220, SAMPLE_RATE, { seed: 2, seconds: 0.5 });
    expect(Array.from(a)).not.toEqual(Array.from(b));
  });

  it('damps faster with a lower decay', () => {
    const bright = generatePluckSamples(220, SAMPLE_RATE, { seed: 5, decay: 0.999 });
    const dull = generatePluckSamples(220, SAMPLE_RATE, { seed: 5, decay: 0.98 });
    const tail = Math.floor(bright.length * 0.75);

    expect(rms(dull, tail, dull.length)).toBeLessThan(
      rms(bright, tail, bright.length),
    );
  });

  it('rejects nonsense input rather than producing silence', () => {
    expect(() => generatePluckSamples(0, SAMPLE_RATE, { seed: 1 })).toThrow();
    expect(() => generatePluckSamples(-100, SAMPLE_RATE, { seed: 1 })).toThrow();
    expect(() => generatePluckSamples(220, 0, { seed: 1 })).toThrow();
  });
});
