import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { usePinCentered } from './composiPin';
import { NodeShell, cellOff, ACCENT } from './ComposiNode';
import { Kicker } from './sections';
import { SoundCtx } from './blip';
import { playPiano, preloadPiano, stopAllPiano } from './pianoSampler';
import { playDrum, preloadDrums, stopAllDrums } from './drumSampler';
import { useInView } from '../../utils/aboutMotion';
import { csData } from '../../data/composiStoryData';
import './composi-story.css';

// Twelve rows, one for each semitone of an octave. Five of them are in the key (C minor pentatonic). Seven are not.
const COLS = 16;
const CELL = 22; // the app uses 16 px, no gap: a little larger here so the fold reads
const ROW_H = 22;
const LABEL_W = 34;
const KEY = [0, 3, 5, 7, 10];
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SEMIS = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]; // top row first
const nearestKey = (s) => KEY.reduce((best, k) => (Math.abs(k - s) < Math.abs(best - s) ? k : best), KEY[0]);
const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

const STEP_MS = 260;
const NOTE_DURATION = 0.9;
const LOOPS_PER_PLAY = 2;
const TOTAL_PLAY_STEPS = COLS * LOOPS_PER_PLAY;
const PIANO_PRELOAD = ['C3', 'D#3', 'F3', 'G3', 'A#3', 'C4', 'D#4', 'F4', 'G4', 'A#4'];
const DRUM_PRELOAD = ['kick', 'snare', 'hi-hat'];

// Five C minor pentatonic notes played once, rising, when the second paragraph arrives.
const RISING_PENTATONIC = [
  ['C4', 0, 0.45],
  ['D#4', 0.16, 0.45],
  ['F4', 0.32, 0.45],
  ['G4', 0.48, 0.45],
  ['A#4', 0.64, 0.45],
];
const RISING_MS = 720;

// 16-step C minor pentatonic piano chords and notes played during the fold animation.
const FOLD_PIANO = {
  0: [
    { note: 'C3', duration: 0.75, gain: 0.32 },
    { note: 'D#4', duration: 0.75, gain: 0.32 },
    { note: 'G4', duration: 0.75, gain: 0.32 },
  ],
  2: [{ note: 'A#4', duration: 0.35, gain: 0.4 }],
  4: [
    { note: 'F3', duration: 0.75, gain: 0.32 },
    { note: 'C4', duration: 0.75, gain: 0.32 },
    { note: 'G4', duration: 0.75, gain: 0.32 },
  ],
  6: [{ note: 'D#4', duration: 0.35, gain: 0.4 }],
  8: [
    { note: 'D#3', duration: 0.75, gain: 0.32 },
    { note: 'A#3', duration: 0.75, gain: 0.32 },
    { note: 'G4', duration: 0.75, gain: 0.32 },
  ],
  10: [{ note: 'F4', duration: 0.35, gain: 0.4 }],
  12: [
    { note: 'G3', duration: 0.75, gain: 0.32 },
    { note: 'D#4', duration: 0.75, gain: 0.32 },
    { note: 'A#4', duration: 0.75, gain: 0.32 },
  ],
  14: [{ note: 'G4', duration: 0.35, gain: 0.4 }],
  15: [{ note: 'D#4', duration: 0.3, gain: 0.36 }],
};

const playFoldStep = (stepIndex) => {
  const pianoHits = FOLD_PIANO[stepIndex];
  if (pianoHits) {
    pianoHits.forEach(({ note, duration, gain }) => {
      playPiano(note, { duration, gain });
    });
  }
  if (stepIndex % 4 === 0) playDrum('kick', { gain: 0.45 });
  if (stepIndex === 4 || stepIndex === 12) playDrum('snare', { gain: 0.45 });
  if (stepIndex % 2 === 0) playDrum('hi-hat', { gain: 0.38 });
};

const stopAllSounds = () => {
  stopAllPiano();
  stopAllDrums();
};

// Cells that start lit: column, semitone. Six of them clash with the key.
export const START = [[0, 0], [2, 2], [3, 5], [5, 6], [6, 7], [8, 9], [9, 10], [10, 1], [12, 4], [13, 8], [14, 3]];
const makeStart = () => START.map(([col, s]) => ({ col, from: s, to: nearestKey(s) }));

// A clashing cell is pale grey. It turns lime as it settles in the key. No other colour.
const PALE = [226, 226, 232];
const LIME = [198, 241, 53];
const mix = (t) => `rgb(${PALE.map((c, i) => Math.round(c + (LIME[i] - c) * t)).join(',')})`;

const EASE_OUT = [0.23, 1, 0.32, 1];

// ---------------------------------------------------------------- the grid, in the Composi node style. f: 0 all twelve rows, 1 only the key rows.
export const Grid = ({ f, cells, step, interactive, onTap }) => {
  const e = ease(f);
  const rowH = (s) => (KEY.includes(s) ? ROW_H : ROW_H * (1 - e));
  const tops = {}; let y = 0;
  SEMIS.forEach((s) => { tops[s] = y; y += rowH(s); });
  const total = y;
  const w = COLS * CELL;
  return (
    <div className="relative" style={{ width: LABEL_W + w, height: total }} role="group" aria-label="Step grid">
      {SEMIS.map((s) => {
        const key = KEY.includes(s);
        return (
          <div key={s} className="absolute left-0 flex items-center overflow-hidden" style={{ top: tops[s], height: rowH(s), opacity: key ? 1 : 1 - e, width: LABEL_W + w }}>
            <span className={`font-mono text-[8px] uppercase tracking-wider ${key ? 'text-[#c6f135]' : 'text-white/30'}`} style={{ width: LABEL_W }}>{NAMES[s]}</span>
            <div className="flex">
              {Array.from({ length: COLS }, (_, c) => (
                <button key={c} type="button" tabIndex={interactive && key ? 0 : -1} disabled={!(interactive && key)} onClick={() => onTap(c, s)} aria-label={`${NAMES[s]} step ${c + 1}`}
                  className={`block ${interactive && key ? 'cursor-pointer hover:brightness-150' : 'cursor-default'}`}
                  style={{ width: CELL, height: Math.max(0, rowH(s)), borderRadius: 3, background: cellOff(c), boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.06)' }} />
              ))}
            </div>
          </div>
        );
      })}
      {step >= 0 && <div className="absolute pointer-events-none" style={{ left: LABEL_W + step * CELL, top: 0, width: CELL, height: total, background: 'rgba(198,241,53,0.14)' }} />}
      {cells.map((c, i) => {
        const clash = !KEY.includes(c.from);
        const cy = tops[c.from] + (tops[c.to] - tops[c.from]) * (clash ? e : 0);
        return (
          <span key={`${c.col}-${c.from}-${i}`} className="absolute pointer-events-none"
            style={{ left: LABEL_W + c.col * CELL, top: cy, width: CELL, height: ROW_H, borderRadius: 3, background: clash ? mix(e) : ACCENT, boxShadow: 'inset 0 0 0 0.5px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.35)', outline: clash && e < 0.5 ? '1px dashed rgba(255,255,255,0.5)' : 'none', filter: step === c.col ? 'brightness(1.3)' : 'none' }} />
        );
      })}
    </div>
  );
};

// ---------------------------------------------------------------- section 2 (the calm): 3 scroll steps, 140 vh each; rows fold to the key, then the grid is yours to play
export const Calm = ({ soundEnabled }) => {
  const d = csData.calm;
  const ctxSound = useContext(SoundCtx);
  const soundOn = false; // Origin is silent: the sound did not work well here
  const { pinned, now, p, trackProps, stageProps, settled } = usePinCentered(3, 55, false);
  const [settledState, setSettledState] = useState(-1);
  useEffect(() => {
    if (!pinned) return;
    if (now < 0) {
      setSettledState(-1);
    } else if (settled) {
      setSettledState(now);
    }
  }, [pinned, settled, now]);

  const visibleState = pinned ? settledState : 2;
  const activeState = Math.max(0, visibleState);
  // The fold runs on a timer when the second step arrives, so it always rests fully folded or fully open.
  // (Following raw scroll left the step resting mid-fold, with cells not yet in their rows.)
  const foldTarget = pinned ? (settledState >= 1 ? 1 : 0) : 1;
  const [foldF, setFoldF] = useState(foldTarget);
  const foldRef = useRef(foldTarget);
  useEffect(() => {
    if (foldRef.current === foldTarget) return undefined;
    const from = foldRef.current;
    const t0 = performance.now();
    const ms = 1500 * Math.max(0.35, Math.abs(foldTarget - from));
    let raf = 0;
    const run = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      const v = from + (foldTarget - from) * k;
      foldRef.current = v;
      setFoldF(v);
      if (k < 1) raf = requestAnimationFrame(run);
    };
    raf = requestAnimationFrame(run);
    return () => cancelAnimationFrame(raf);
  }, [foldTarget]);
  const f = foldF;
  const interactive = !pinned || activeState === 2;

  const [prevTextState, setPrevTextState] = useState(visibleState);
  const [curTextState, setCurTextState] = useState(visibleState);
  if (visibleState !== curTextState) {
    setPrevTextState(curTextState);
    setCurTextState(visibleState);
  }
  const isOneToTwo = (prevTextState === 0 && curTextState === 1) || (prevTextState === 1 && curTextState === 0);

  const [cells, setCells] = useState(makeStart);
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [playNonce, setPlayNonce] = useState(0);
  const [beforeStep, setBeforeStep] = useState(-1);
  const [beforePlaying, setBeforePlaying] = useState(false);
  const [beforeNonce, setBeforeNonce] = useState(0);

  const cellsRef = useRef(cells);
  cellsRef.current = cells;
  const fRef = useRef(f);
  fRef.current = f;
  const soundOnRef = useRef(soundOn);
  soundOnRef.current = soundOn;
  const prevSoundOn = useRef(soundOn);
  const risingUntilRef = useRef(0);

  const box = useRef(null);
  const inView = useInView(box, { threshold: 0.15, once: false });

  useEffect(() => {
    if (soundOn) {
      preloadPiano(PIANO_PRELOAD);
      preloadDrums(DRUM_PRELOAD);
    }
  }, [soundOn]);

  // Stop all audio, timers, and active playback loops on unmount.
  useEffect(() => () => {
    stopAllSounds();
  }, []);

  // Stop all sounds and active playback loops immediately when sound turns off.
  useEffect(() => {
    if (!soundOn) {
      stopAllSounds();
      if (prevSoundOn.current) {
        setPlaying(false);
        setStep(-1);
        setBeforePlaying(false);
        setBeforeStep(-1);
      }
    }
    prevSoundOn.current = soundOn;
  }, [soundOn]);

  // Stop playback when section leaves the viewport.
  useEffect(() => {
    if (!inView) {
      stopAllSounds();
      setPlaying(false);
      setStep(-1);
      setBeforePlaying(false);
      setBeforeStep(-1);
    }
  }, [inView]);

  const tap = useCallback((col, s) => {
    setCells((cur) => {
      const at = cur.findIndex((c) => c.col === col && c.to === s);
      if (at >= 0) return cur.filter((_, i) => i !== at);
      return [...cur, { col, from: s, to: s }];
    });
    if (soundOn) {
      playPiano(NAMES[s], { duration: NOTE_DURATION, gain: 0.48 });
    }
  }, [soundOn]);

  const togglePlay = useCallback(() => {
    if (playing) {
      setPlaying(false);
      setStep(-1);
      stopAllSounds();
      return;
    }
    stopAllSounds();
    setBeforePlaying(false);
    setBeforeStep(-1);
    setPlaying(true);
    setPlayNonce((n) => n + 1);
  }, [playing]);

  const toggleBeforePlay = useCallback(() => {
    if (beforePlaying) {
      setBeforePlaying(false);
      setBeforeStep(-1);
      stopAllSounds();
      return;
    }
    stopAllSounds();
    setPlaying(false);
    setStep(-1);
    setBeforePlaying(true);
    setBeforeNonce((n) => n + 1);
  }, [beforePlaying]);

  // User-triggered playback: starts from step 0, runs exactly two 16-step loops, then stops.
  useEffect(() => {
    if (!playing || !inView) {
      setStep(-1);
      return undefined;
    }

    const triggerStep = (s) => {
      setStep(s);
      if (!soundOnRef.current) return;
      const useTarget = fRef.current >= 0.5;
      cellsRef.current
        .filter((c) => c.col === s)
        .forEach((c) => {
          const semi = useTarget ? c.to : c.from;
          playPiano(NAMES[semi], { duration: NOTE_DURATION, gain: 0.45 });
        });
    };

    triggerStep(0);
    let count = 1;
    const iv = setInterval(() => {
      if (count >= TOTAL_PLAY_STEPS) {
        clearInterval(iv);
        setStep(-1);
        setPlaying(false);
        return;
      }
      triggerStep(count % COLS);
      count += 1;
    }, STEP_MS);

    return () => clearInterval(iv);
  }, [playing, playNonce, inView]);

  // Unpinned "Before: any note" card playback: same 2-loop toggle behaviour for its 12-row pattern.
  useEffect(() => {
    if (!beforePlaying || !inView || pinned) {
      setBeforeStep(-1);
      return undefined;
    }

    const triggerStep = (s) => {
      setBeforeStep(s);
      if (!soundOnRef.current) return;
      START
        .filter(([col]) => col === s)
        .forEach(([, semi]) => {
          playPiano(NAMES[semi], { duration: NOTE_DURATION, gain: 0.45 });
        });
    };

    triggerStep(0);
    let count = 1;
    const iv = setInterval(() => {
      if (count >= TOTAL_PLAY_STEPS) {
        clearInterval(iv);
        setBeforeStep(-1);
        setBeforePlaying(false);
        return;
      }
      triggerStep(count % COLS);
      count += 1;
    }, STEP_MS);

    return () => clearInterval(iv);
  }, [beforePlaying, beforeNonce, inView, pinned]);

  // Play the five pentatonic notes once, rising, when the second paragraph arrives.
  const arrivalState = pinned ? settledState : -1;
  const lastArrival = useRef(-1);
  useEffect(() => {
    if (lastArrival.current === arrivalState) return;
    lastArrival.current = arrivalState;
    if (!soundOn || !inView || arrivalState !== 1) return;
    RISING_PENTATONIC.forEach(([note, when, gain]) => {
      playPiano(note, { when, duration: 0.7, gain });
    });
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    risingUntilRef.current = nowMs + RISING_MS;
  }, [arrivalState, inView, soundOn]);

  // During the fold animation (0 < f < 1), loop the 16-step pentatonic piano + drum beat.
  const foldingActive = pinned && settled && inView && soundOn && f > 0 && f < 1 && !playing;
  useEffect(() => {
    if (!foldingActive) return undefined;

    let iv = null;
    let delayTimer = null;
    let foldStep = 0;

    const startBeat = () => {
      if (!soundOnRef.current) return;
      playFoldStep(0);
      foldStep = 1;
      iv = setInterval(() => {
        if (!soundOnRef.current) {
          clearInterval(iv);
          return;
        }
        playFoldStep(foldStep);
        foldStep = (foldStep + 1) % COLS;
      }, STEP_MS);
    };

    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const waitMs = Math.max(0, risingUntilRef.current - nowMs);
    if (waitMs > 0) {
      delayTimer = setTimeout(startBeat, waitMs);
    } else {
      startBeat();
    }

    return () => {
      if (delayTimer) clearTimeout(delayTimer);
      if (iv) clearInterval(iv);
    };
  }, [foldingActive]);

  return (
    <section
      id="cs-calm"
      className={
        pinned
          ? 'border-b border-zinc-200 dark:border-zinc-800'
          : 'py-16 sm:py-20 border-b border-zinc-200 dark:border-zinc-800'
      }
    >
      <div {...trackProps}>
        <div
          {...stageProps}
          className={pinned ? `${stageProps.className} gap-5` : stageProps.className}
          ref={(el) => { stageProps.ref.current = el; box.current = el; }}
        >
          <div className="space-y-2 max-w-3xl">
            <Kicker>{d.kicker}</Kicker>
            <h2 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-zinc-900 dark:text-white">
              {d.title}
            </h2>
          </div>

          <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10 items-center">
            <div className="space-y-4 max-w-md">
              {pinned ? (
                <div className="grid">
                  {d.beats.map((line, i) => {
                    const isActive = i === visibleState;
                    const fadeDur = isOneToTwo ? 0.9 : 0.28;
                    return (
                      <motion.p
                        key={i}
                        initial={false}
                        aria-hidden={!isActive || undefined}
                        animate={{
                          opacity: isActive ? 1 : 0,
                          transform: isActive
                            ? ['translateY(10px)', 'translateY(-2px)', 'translateY(0px)']
                            : 'translateY(-6px)',
                        }}
                        transition={{
                          opacity: { duration: fadeDur, ease: EASE_OUT },
                          transform: isActive
                            ? { duration: 0.36, times: [0, 0.68, 1], ease: EASE_OUT }
                            : { duration: 0.22, ease: EASE_OUT },
                        }}
                        className={`col-start-1 row-start-1 text-lg sm:text-xl leading-snug text-zinc-800 dark:text-zinc-100 ${
                          isActive ? '' : 'pointer-events-none select-none'
                        }`}
                      >
                        {line}
                      </motion.p>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  {d.beats.map((line, i) => (
                    <p key={i} className="text-lg sm:text-xl leading-snug text-zinc-800 dark:text-zinc-100">
                      {line}
                    </p>
                  ))}
                </div>
              )}
              <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">{d.keyNote}</p>
            </div>

            <div className="overflow-x-auto pb-2">
              {pinned ? (
                <NodeShell className="w-fit" playing={playing} onPlay={togglePlay}>
                  <Grid f={f} cells={cells} step={step} interactive={interactive} onTap={tap} />
                </NodeShell>
              ) : (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Before: any note</span>
                    <NodeShell className="w-fit" playing={beforePlaying} onPlay={toggleBeforePlay}>
                      <Grid f={0} cells={makeStart()} step={beforeStep} interactive={false} onTap={() => {}} />
                    </NodeShell>
                  </div>
                  <div className="space-y-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">After: the key</span>
                    <NodeShell className="w-fit" playing={playing} onPlay={togglePlay}>
                      <Grid f={1} cells={cells} step={step} interactive onTap={tap} />
                    </NodeShell>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
