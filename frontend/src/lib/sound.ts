// ─── Sound Engine — synthesized wooden percussion using Web Audio API ───
import { useSettingsStore } from '../stores/settings.store';

let audioCtx: AudioContext | null = null;

function isSfxEnabled(): boolean {
  try {
    return useSettingsStore.getState().sfxEnabled;
  } catch {
    return true;
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!audioCtx) audioCtx = new AudioCtor();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function woodClick(duration: number, _freq: number, gain: number, filterFreq: number) {
  if (!isSfxEnabled()) return;
  try {
    const c = getAudioContext();
    if (!c) return;
    const now = c.currentTime;

    const bufferSize = Math.max(1, Math.floor(c.sampleRate * duration));
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / c.sampleRate;
      const env = Math.exp(-t / (duration * 0.16));
      data[i] = (Math.random() * 2 - 1) * env * gain;
    }

    const source = c.createBufferSource();
    source.buffer = buffer;

    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.85;

    const gainNode = c.createGain();
    gainNode.gain.setValueAtTime(gain * 0.55, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

    source.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(c.destination);
    source.start(now);
    source.stop(now + duration);
  } catch {
    // Ignore audio errors when Web Audio is restricted
  }
}

/** Piece placed on board — short wooden click, ~40ms */
export function playPiecePlace() {
  woodClick(0.04, 800, 0.55, 1250);
}

/** Piece lifted — subtle friction slide, ~30ms */
export function playPieceLift() {
  woodClick(0.025, 2000, 0.18, 2800);
}

/** King in check — deeper resonant knock, ~80ms */
export function playCheck() {
  woodClick(0.08, 400, 0.7, 620);
  setTimeout(() => woodClick(0.06, 350, 0.5, 520), 105);
}

/** Piece captured — sharper impact clack, ~60ms */
export function playCapture() {
  woodClick(0.06, 600, 0.78, 1800);
  setTimeout(() => woodClick(0.03, 1200, 0.32, 2400), 28);
}

/** Game over — ceremonial double-tap ~200ms apart */
export function playGameOver() {
  woodClick(0.1, 300, 0.85, 520);
  setTimeout(() => woodClick(0.08, 250, 0.65, 420), 200);
}
