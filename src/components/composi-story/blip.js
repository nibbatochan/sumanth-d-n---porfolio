import { createContext, useContext } from 'react';

// A short soft note for a click. Only plays when the site sound toggle is on. One Web Audio context, no library.
export const SoundCtx = createContext(false);
let ctx = null;
export const playNote = (semi = 0, len = 0.28, vol = 0.16) => {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime; const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = 261.63 * Math.pow(2, semi / 12);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + len + 0.03);
  } catch (e) { /* no audio: stay silent */ }
};
const KEY = [0, 3, 5, 7, 10, 12]; // C minor pentatonic
export const useBlip = () => {
  const on = useContext(SoundCtx);
  return (i = 0) => { if (on) playNote(KEY[i % KEY.length]); };
};
