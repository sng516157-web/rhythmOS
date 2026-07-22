/** Web Audio helpers — no asset files. */

let sharedCtx: AudioContext | null = null;

export function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  sharedCtx ??= new Ctx();
  return sharedCtx;
}

function getContext(): AudioContext | null {
  return getAudioContext();
}

function resume(ctx: AudioContext) {
  if (ctx.state === "suspended") void ctx.resume();
}

/** Call from a click so later timer/complete sounds are allowed. */
export function unlockAudio(): void {
  const ctx = getContext();
  if (!ctx) return;
  resume(ctx);
}

const COMPLETE_FREQS = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];

export function playCompleteNote(options?: {
  step?: number;
  soft?: boolean;
}): void {
  const ctx = getContext();
  if (!ctx) return;
  resume(ctx);

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const step = Math.max(0, options?.step ?? 0);
  const freq = COMPLETE_FREQS[step % COMPLETE_FREQS.length] ?? 329.63;

  osc.type = options?.soft ? "sine" : "triangle";
  osc.frequency.setValueAtTime(freq, now);

  const peak = options?.soft ? 0.07 : 0.11;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.45);
}

/**
 * Distinctive RhythmOS timer chime: rising C–E–G–C motif
 * (softer complete-note pluck left for note completion).
 */
export function playRhythmOsTimerChime(): void {
  const ctx = getContext();
  if (!ctx) return;
  resume(ctx);

  const now = ctx.currentTime;
  // Motif: open major arpeggio then octave land — “RhythmOS doorbell”
  const notes: { freq: number; at: number; dur: number; peak: number }[] = [
    { freq: 261.63, at: 0, dur: 0.22, peak: 0.1 }, // C4
    { freq: 329.63, at: 0.2, dur: 0.22, peak: 0.11 }, // E4
    { freq: 392.0, at: 0.4, dur: 0.22, peak: 0.12 }, // G4
    { freq: 523.25, at: 0.62, dur: 0.55, peak: 0.13 }, // C5 hold
    { freq: 392.0, at: 1.05, dur: 0.35, peak: 0.08 }, // soft G4 settle
  ];

  for (const note of notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = now + note.at;
    osc.type = "sine";
    osc.frequency.setValueAtTime(note.freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(note.peak, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + note.dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + note.dur + 0.05);
  }
}
