import {loadSoundEnabled} from './storage';

let audioCtx: AudioContext | null = null;
let soundEnabledState: boolean | null = null;

function isSoundActive(): boolean {
  if (soundEnabledState !== null) {
    return soundEnabledState;
  }
  soundEnabledState = loadSoundEnabled();
  return soundEnabledState;
}

export function setSoundEngineEnabled(enabled: boolean): void {
  soundEnabledState = enabled;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioCtx) {
      const AudioContextCtor =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!AudioContextCtor) return null;
      audioCtx = new AudioContextCtor();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {
        // Ignore auto-resume rejection when blocked by browser policy
      });
    }
    return audioCtx;
  } catch {
    return null;
  }
}

interface ChimeNoteOptions {
  freq: number;
  startOffset: number;
  duration: number;
  gain?: number;
  type?: OscillatorType;
  harmonicMult?: number;
  harmonicGainRatio?: number;
  endFreq?: number;
}

function scheduleChimeNote(ctx: AudioContext, opts: ChimeNoteOptions): void {
  const {
    freq,
    startOffset,
    duration,
    gain = 0.14,
    type = 'sine',
    harmonicMult = 2,
    harmonicGainRatio = 0.18,
    endFreq,
  } = opts;

  const t0 = ctx.currentTime + 0.004 + startOffset;
  const attackTime = Math.min(0.01, duration * 0.18);
  const stopTime = t0 + duration;

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.0001, t0);
  masterGain.gain.linearRampToValueAtTime(gain, t0 + attackTime);
  masterGain.gain.exponentialRampToValueAtTime(0.0001, stopTime);
  masterGain.connect(ctx.destination);

  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq && endFreq > 20) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, stopTime);
  }
  osc.connect(masterGain);
  osc.start(t0);
  osc.stop(stopTime + 0.015);

  if (harmonicGainRatio > 0 && freq * harmonicMult < 6500) {
    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.0001, t0);
    harmGain.gain.linearRampToValueAtTime(gain * harmonicGainRatio, t0 + attackTime);
    harmGain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration * 0.65);
    harmGain.connect(ctx.destination);

    const harmOsc = ctx.createOscillator();
    harmOsc.type = 'triangle';
    harmOsc.frequency.setValueAtTime(freq * harmonicMult, t0);
    harmOsc.connect(harmGain);
    harmOsc.start(t0);
    harmOsc.stop(stopTime + 0.015);
  }
}

/**
 * Crisp, pleasant marimba/chime two-note ascending tone whose pitch subtly climbs
 * higher as the user's consecutive streak increases (capped cleanly at +8 semitones).
 */
export function playCorrect(streak = 1): void {
  if (!isSoundActive()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const clampedSteps = Math.max(0, Math.min(8, streak - 1));
    const pitchScale = Math.pow(2, clampedSteps / 12);
    // Warm C5 -> G5 marimba fifth climbing gently up to G#5 -> D#6
    const firstFreq = 523.25 * pitchScale;
    const secondFreq = 783.99 * pitchScale;

    scheduleChimeNote(ctx, {
      freq: firstFreq,
      startOffset: 0,
      duration: 0.16,
      gain: 0.13,
      type: 'sine',
      harmonicMult: 2,
      harmonicGainRatio: 0.22,
    });

    scheduleChimeNote(ctx, {
      freq: secondFreq,
      startOffset: 0.072,
      duration: 0.28,
      gain: 0.155,
      type: 'sine',
      harmonicMult: 2,
      harmonicGainRatio: 0.2,
    });
  } catch {
    // Never throw if audio is blocked
  }
}

/**
 * Exciting sparkling 3-to-4 note power-up arpeggio triggered on consecutive streaks
 * of 3, 5, 7, or 10+.
 */
export function playStreakMilestone(streak: number): void {
  if (!isSoundActive()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    let notes: number[];
    if (streak >= 10) {
      // Radiant F major octave power-up (F5 - A5 - C6 - F6)
      notes = [698.46, 880.0, 1046.5, 1396.91];
    } else if (streak >= 7) {
      // Bright E major octave arpeggio (E5 - G#5 - B5 - E6)
      notes = [659.25, 830.61, 987.77, 1318.51];
    } else if (streak >= 5) {
      // Fiery D major octave arpeggio (D5 - F#5 - A5 - D6)
      notes = [587.33, 739.99, 880.0, 1174.66];
    } else {
      // Crisp 3-note C major triad (C5 - E5 - G5)
      notes = [523.25, 659.25, 783.99];
    }

    const stepSec = notes.length === 4 ? 0.062 : 0.07;
    notes.forEach((freq, idx) => {
      const isLast = idx === notes.length - 1;
      scheduleChimeNote(ctx, {
        freq,
        startOffset: idx * stepSec,
        duration: isLast ? 0.36 : 0.19,
        gain: isLast ? 0.165 : 0.13,
        type: 'sine',
        harmonicMult: 2,
        harmonicGainRatio: isLast ? 0.25 : 0.18,
      });
    });
  } catch {
    // Never throw if audio is blocked
  }
}

/**
 * Gentle, low muted double-thud tone (clear feedback without sounding harsh or annoying).
 */
export function playWrong(): void {
  if (!isSoundActive()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    scheduleChimeNote(ctx, {
      freq: 210,
      endFreq: 168,
      startOffset: 0,
      duration: 0.13,
      gain: 0.13,
      type: 'sine',
      harmonicGainRatio: 0.06,
    });

    scheduleChimeNote(ctx, {
      freq: 158,
      endFreq: 126,
      startOffset: 0.095,
      duration: 0.17,
      gain: 0.12,
      type: 'sine',
      harmonicGainRatio: 0.05,
    });
  } catch {
    // Never throw if audio is blocked
  }
}

/**
 * Uplifting celebratory major-chord fanfare + shimmering chime cascade.
 * Adds an extra sparkling high chime cascade when isFlawless is true.
 */
export function playVictory(isFlawless: boolean): void {
  if (!isSoundActive()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    // Ascending C-major fanfare: C5 -> E5 -> G5 -> C6
    const fanfare = [
      {freq: 523.25, offset: 0, dur: 0.22, gain: 0.13},
      {freq: 659.25, offset: 0.085, dur: 0.24, gain: 0.135},
      {freq: 783.99, offset: 0.17, dur: 0.26, gain: 0.14},
      {freq: 1046.5, offset: 0.265, dur: 0.56, gain: 0.165},
    ];

    for (const note of fanfare) {
      scheduleChimeNote(ctx, {
        freq: note.freq,
        startOffset: note.offset,
        duration: note.dur,
        gain: note.gain,
        type: 'sine',
        harmonicMult: 2,
        harmonicGainRatio: 0.2,
      });
    }

    // Warm chord bloom underneath final C6
    scheduleChimeNote(ctx, {
      freq: 523.25,
      startOffset: 0.265,
      duration: 0.52,
      gain: 0.08,
      type: 'triangle',
      harmonicGainRatio: 0,
    });
    scheduleChimeNote(ctx, {
      freq: 659.25,
      startOffset: 0.265,
      duration: 0.52,
      gain: 0.08,
      type: 'sine',
      harmonicGainRatio: 0,
    });

    // Shimmering chime cascade
    const shimmerNotes = isFlawless
      ? [1318.51, 1567.98, 1760.0, 2093.0] // Extra celebratory 4-note golden sparkle (E6-G6-A6-C7)
      : [1318.51, 1567.98]; // Subtle 2-note chime shimmer (E6-G6)

    shimmerNotes.forEach((freq, idx) => {
      scheduleChimeNote(ctx, {
        freq,
        startOffset: 0.42 + idx * 0.058,
        duration: 0.34,
        gain: isFlawless ? 0.095 : 0.075,
        type: 'sine',
        harmonicGainRatio: 0.12,
      });
    });
  } catch {
    // Never throw if audio is blocked
  }
}

/**
 * Gentle encouraging completion chime for Mini-Mock submissions below 80%.
 */
export function playCompletionChime(): void {
  if (!isSoundActive()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const notes = [440.0, 554.37, 659.25]; // Warm A-major triad (A4 - C#5 - E5)
    notes.forEach((freq, idx) => {
      scheduleChimeNote(ctx, {
        freq,
        startOffset: idx * 0.085,
        duration: idx === 2 ? 0.36 : 0.2,
        gain: 0.115,
        type: 'sine',
        harmonicGainRatio: 0.14,
      });
    });
  } catch {
    // Never throw if audio is blocked
  }
}

/**
 * Subtle short tactile pop for Mini-Mock option clicks and UI sound toggle confirmation.
 */
export function playSoftClick(): void {
  if (!isSoundActive()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    scheduleChimeNote(ctx, {
      freq: 540,
      endFreq: 310,
      startOffset: 0,
      duration: 0.036,
      gain: 0.075,
      type: 'sine',
      harmonicGainRatio: 0,
    });
  } catch {
    // Never throw if audio is blocked
  }
}
