import React, { useEffect } from 'react';
import { useSettingsStore } from '../../stores/settings.store';

const TRACKS: Record<'welcome' | 'main', string> = {
  welcome: '/welcome_screen_bg_song.mp3',
  main: '/main_screen_bg_song.mp3',
};

interface BackgroundMusicProps {
  screen: 'welcome' | 'main';
}

const FADE_MS = 1000;
const VOLUME = 0.4;

const audioCache: Record<string, HTMLAudioElement> = {};
let activeSrc: string | null = null;
let activeFade: ReturnType<typeof setInterval> | null = null;

function getOrCreateAudio(src: string): HTMLAudioElement {
  if (!audioCache[src]) {
    const a = new Audio(src);
    a.loop = true;
    a.preload = 'none';
    a.volume = 0;
    audioCache[src] = a;
  }
  return audioCache[src]!;
}

function clearFade() {
  if (activeFade !== null) {
    clearInterval(activeFade);
    activeFade = null;
  }
}

function fadeTo(src: string, targetVol: number) {
  clearFade();
  const audio = getOrCreateAudio(src);
  activeSrc = src;

  if (targetVol === 0 && audio.paused) {
    audio.volume = 0;
    return;
  }

  const startVol = audio.volume;
  const steps = 20;
  let step = 0;

  if (audio.paused && targetVol > 0) {
    audio.play().catch(() => {});
  }

  activeFade = setInterval(() => {
    step++;
    const t = step / steps;
    audio.volume = startVol + (targetVol - startVol) * (1 - (1 - t) * (1 - t));
    if (step >= steps) {
      clearInterval(activeFade!);
      activeFade = null;
      audio.volume = targetVol;
      if (targetVol === 0) audio.pause();
    }
  }, FADE_MS / steps);
}

function stopAndReset(audio: HTMLAudioElement) {
  audio.pause();
  audio.currentTime = 0;
  audio.volume = 0;
}

export function retryPlayer() {
  const audio = activeSrc ? audioCache[activeSrc] : null;
  if (!audio || !audio.paused) return;
  const want = useSettingsStore.getState().musicEnabled ? VOLUME : 0;
  if (want === 0) return;
  audio.volume = 0;
  audio
    .play()
    .then(() => {
      const wantNow = useSettingsStore.getState().musicEnabled ? VOLUME : 0;
      if (wantNow > 0 && activeSrc) {
        fadeTo(activeSrc, wantNow);
      } else {
        audio.volume = 0;
        audio.pause();
      }
    })
    .catch(() => {});
}

export const BackgroundMusic: React.FC<BackgroundMusicProps> = ({ screen }) => {
  const musicEnabled = useSettingsStore((s) => s.musicEnabled);

  const src = TRACKS[screen];
  const targetVol = musicEnabled ? VOLUME : 0;

  useEffect(() => {
    if (activeSrc !== src) {
      const prevAudio = activeSrc ? audioCache[activeSrc] : null;
      if (prevAudio && !prevAudio.paused) {
        const prevStart = prevAudio.volume;
        const prevSteps = 16;
        let prevStep = 0;
        const prevFade = setInterval(() => {
          prevStep++;
          prevAudio.volume = Math.max(0, prevStart * (1 - prevStep / prevSteps));
          if (prevStep >= prevSteps) {
            clearInterval(prevFade);
            stopAndReset(prevAudio);
          }
        }, FADE_MS / prevSteps);
      }
      fadeTo(src, targetVol);
    } else {
      fadeTo(src, targetVol);
    }
  }, [src, targetVol]);

  useEffect(() => {
    const onGesture = () => retryPlayer();
    document.addEventListener('click', onGesture);
    document.addEventListener('keydown', onGesture);
    return () => {
      document.removeEventListener('click', onGesture);
      document.removeEventListener('keydown', onGesture);
    };
  }, []);

  return null;
};
