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

export type CombatSkillSfxKind =
  | 'king'
  | 'advisor'
  | 'elephant'
  | 'horse'
  | 'chariot'
  | 'cannon'
  | 'soldier';

function toneBurst(
  startFreq: number,
  endFreq: number,
  duration: number,
  gainPeak: number,
  type: OscillatorType = 'triangle',
  delayMs: number = 0,
) {
  if (!isSfxEnabled()) return;
  const run = () => {
    try {
      const c = getAudioContext();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore Web Audio errors
    }
  };
  if (delayMs > 0) setTimeout(run, delayMs);
  else run();
}

function noiseSweep(
  startFreq: number,
  endFreq: number,
  duration: number,
  gainPeak: number,
  q: number = 1.6,
  delayMs: number = 0,
) {
  if (!isSfxEnabled()) return;
  const run = () => {
    try {
      const c = getAudioContext();
      if (!c) return;
      const now = c.currentTime;
      const len = Math.max(1, Math.floor(c.sampleRate * duration));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(startFreq, now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), now + duration);
      filter.Q.value = q;
      const g = c.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.04, duration * 0.2));
      g.gain.exponentialRampToValueAtTime(0.001, now + duration);
      src.connect(filter);
      filter.connect(g);
      g.connect(c.destination);
      src.start(now);
      src.stop(now + duration + 0.02);
    } catch {
      // Ignore Web Audio errors
    }
  };
  if (delayMs > 0) setTimeout(run, delayMs);
  else run();
}

/** Synthesized signature combat skill SFX for all 7 Xiangqi unit types */
export function playCombatSkillSfx(skill: CombatSkillSfxKind) {
  if (!isSfxEnabled()) return;
  switch (skill) {
    case 'soldier': // Double spear thrust whoosh + sharp metallic ping
      noiseSweep(1600, 3200, 0.14, 0.28, 2.2, 40);
      toneBurst(1480, 740, 0.09, 0.14, 'triangle', 140);
      noiseSweep(1900, 3600, 0.12, 0.26, 2.4, 210);
      toneBurst(1760, 620, 0.13, 0.18, 'square', 280);
      break;
    case 'advisor': // Twin curved dao steel slash + crisp ring
      noiseSweep(900, 2800, 0.18, 0.36, 1.5, 40);
      noiseSweep(2400, 700, 0.2, 0.32, 1.4, 180);
      toneBurst(1320, 660, 0.36, 0.16, 'sine', 290);
      break;
    case 'horse': // Cavalry gallop whoosh + piercing lance strike
      noiseSweep(650, 2100, 0.22, 0.32, 1.3, 20);
      toneBurst(180, 75, 0.12, 0.26, 'sine', 160);
      toneBurst(1540, 520, 0.22, 0.18, 'sawtooth', 330);
      noiseSweep(2600, 900, 0.16, 0.26, 2.0, 340);
      break;
    case 'chariot': // Heavy roaring wheels + smashing impact crunch
      noiseSweep(180, 420, 0.34, 0.38, 0.9, 0);
      toneBurst(130, 42, 0.28, 0.36, 'sawtooth', 320);
      noiseSweep(1200, 240, 0.26, 0.42, 1.0, 340);
      break;
    case 'elephant': // Deep seismic ground stomp + low rumble
      toneBurst(140, 34, 0.42, 0.45, 'sine', 340);
      noiseSweep(480, 110, 0.36, 0.44, 0.85, 350);
      toneBurst(88, 28, 0.3, 0.3, 'triangle', 430);
      break;
    case 'cannon': // Muzzle pop -> whistling shell -> booming fireball explosion
      noiseSweep(520, 140, 0.18, 0.44, 0.9, 0);
      toneBurst(1100, 420, 0.32, 0.08, 'sine', 120);
      toneBurst(125, 28, 0.55, 0.5, 'sine', 490);
      noiseSweep(920, 120, 0.48, 0.52, 0.7, 490);
      break;
    case 'king': // Heavenly golden sword beam + resonant ceremonial gong
      toneBurst(440, 880, 0.28, 0.18, 'triangle', 60);
      noiseSweep(1400, 3200, 0.28, 0.32, 1.8, 120);
      toneBurst(220, 110, 0.78, 0.34, 'sine', 390);
      toneBurst(523, 261, 0.55, 0.18, 'triangle', 410);
      break;
  }
}
