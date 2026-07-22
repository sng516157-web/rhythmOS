import { getAudioContext, unlockAudio } from "./play-complete-note";
import type { LivingScoreBar, LivingScoreEvent } from "./living-score";

const BEAT_SEC = 60 / 72; // ~72 BPM
const PHRASE_BREATH_SEC = 0.04;
const LEGATO_OVERLAP_SEC = 0.045;

export type PlaybackSessionState = "idle" | "playing";

type ActiveVoice = {
  osc: OscillatorNode;
  gain: GainNode;
};

export type Articulation = {
  attack: number;
  release: number;
  peak: number;
};

/** Pure envelope timing from beat length — short plucks vs long held tones. */
export function articulationFromBeats(
  beats: number,
  carried = false,
): Articulation {
  if (carried || beats >= 2) {
    return { attack: 0.08, release: 0.14, peak: 0.075 };
  }
  if (beats <= 0.75) {
    return { attack: 0.012, release: 0.055, peak: 0.09 };
  }
  return { attack: 0.028, release: 0.09, peak: 0.08 };
}

let sessionState: PlaybackSessionState = "idle";
let activeVoices: ActiveVoice[] = [];
let stopTimer: ReturnType<typeof setTimeout> | null = null;
let onStateChange: ((state: PlaybackSessionState) => void) | null = null;

export function getPlaybackState(): PlaybackSessionState {
  return sessionState;
}

export function setPlaybackStateListener(
  listener: ((state: PlaybackSessionState) => void) | null,
): void {
  onStateChange = listener;
}

function setState(next: PlaybackSessionState) {
  sessionState = next;
  onStateChange?.(next);
}

export function stopLivingScorePlayback(): void {
  if (stopTimer != null) {
    clearTimeout(stopTimer);
    stopTimer = null;
  }
  for (const voice of activeVoices) {
    try {
      voice.gain.gain.cancelScheduledValues(0);
      voice.gain.gain.setValueAtTime(0.0001, voice.gain.context.currentTime);
      voice.osc.stop();
    } catch {
      // already stopped
    }
  }
  activeVoices = [];
  setState("idle");
}

/**
 * Pure scheduling length helper — testable without AudioContext.
 * Includes phrase breath after rests (approx).
 */
export function compositionDurationSec(bars: LivingScoreBar[]): number {
  let beats = 0;
  let breathSec = 0;
  for (const bar of bars) {
    for (const event of bar.events) {
      beats += event.duration;
      if (event.isRest) breathSec += PHRASE_BREATH_SEC;
    }
    beats += 0.5; // brief bar gap
  }
  return Math.max(beats * BEAT_SEC + breathSec, 0);
}

function schedulePitched(
  ctx: AudioContext,
  event: LivingScoreEvent,
  startAt: number,
  soundDur: number,
): void {
  const art = articulationFromBeats(
    event.duration,
    !!event.carriedIntoNextBar,
  );
  const peak = event.carriedIntoNextBar ? art.peak * 1.05 : art.peak;
  const releaseStart = Math.max(
    startAt + art.attack + 0.02,
    startAt + soundDur - art.release,
  );

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(peak, startAt + art.attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, releaseStart + art.release);
  gain.connect(ctx.destination);

  // Warm voice: triangle body + quiet sine partial
  const tri = ctx.createOscillator();
  tri.type = "triangle";
  tri.frequency.setValueAtTime(event.pitch!, startAt);
  tri.connect(gain);
  tri.start(startAt);
  tri.stop(startAt + soundDur + art.release + 0.02);
  activeVoices.push({ osc: tri, gain });

  const partialGain = ctx.createGain();
  partialGain.gain.setValueAtTime(0.0001, startAt);
  partialGain.gain.exponentialRampToValueAtTime(
    peak * 0.22,
    startAt + art.attack,
  );
  partialGain.gain.exponentialRampToValueAtTime(
    0.0001,
    releaseStart + art.release,
  );
  partialGain.connect(ctx.destination);

  const sine = ctx.createOscillator();
  sine.type = "sine";
  sine.frequency.setValueAtTime(event.pitch! * 2, startAt);
  sine.connect(partialGain);
  sine.start(startAt);
  sine.stop(startAt + soundDur + art.release + 0.02);
  activeVoices.push({ osc: sine, gain: partialGain });
}

export function playLivingScoreBars(bars: LivingScoreBar[]): boolean {
  const playable = bars.filter((b) => b.events.length > 0);
  if (playable.length === 0) return false;

  const ctx = getAudioContext();
  if (!ctx) return false;

  unlockAudio();
  stopLivingScorePlayback();
  setState("playing");

  let cursor = ctx.currentTime + 0.05;
  let prevLane: number | null = null;

  for (const bar of playable) {
    for (const event of bar.events) {
      const dur = event.duration * BEAT_SEC;

      if (event.isRest || event.pitch == null) {
        cursor += dur + PHRASE_BREATH_SEC;
        prevLane = null;
        continue;
      }

      let audioStart = cursor;
      if (
        prevLane != null &&
        event.staffLane != null &&
        Math.abs(event.staffLane - prevLane) <= 1
      ) {
        audioStart = Math.max(cursor - LEGATO_OVERLAP_SEC, ctx.currentTime);
      }

      schedulePitched(ctx, event, audioStart, dur);
      cursor += dur;
      prevLane = event.staffLane ?? prevLane;
    }
    cursor += 0.5 * BEAT_SEC;
    prevLane = null;
  }

  const ms = Math.ceil((cursor - ctx.currentTime) * 1000) + 120;
  stopTimer = setTimeout(() => {
    stopLivingScorePlayback();
  }, ms);

  return true;
}

export function playLivingScoreBar(bar: LivingScoreBar): boolean {
  return playLivingScoreBars([bar]);
}
