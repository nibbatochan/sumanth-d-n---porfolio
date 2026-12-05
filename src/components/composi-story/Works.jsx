/*
 * Adapted patterns and licences:
 * - Tracing beam & timeline progress rail adapted from Aceternity UI
 *   (`docs/composi-page/references/code/aceternity/tracing-beam.json` and `timeline.json`).
 */
import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import {
  Check,
  DownloadSimple,
  FloppyDisk,
  Sparkle,
} from '@phosphor-icons/react';
import { cn } from '../../lib/utils';
import { csData } from '../../data/composiStoryData';
import { usePrefersReducedMotion } from '../../utils/aboutMotion';
import { usePinCentered } from './composiPin';
import { ACCENT, Knob, cellOff } from './ComposiNode';
import { InstrumentIcon } from './InstrumentIcon';
import { useBlip } from './blip';
import { Kicker } from './sections';

// Shared motion tokens: one curve and one duration for moving parts; stage change at 1100 ms.
const SHARED_EASE = [0.23, 1, 0.32, 1];
const MOVE_DURATION = 0.55;
const MOVE_TRANSITION = { duration: MOVE_DURATION, ease: SHARED_EASE };
const STAGE_ENTER = { duration: 0.45, ease: SHARED_EASE };
const STAGE_EXIT = { duration: 0.25, ease: SHARED_EASE };
const TEXT_ENTER = { duration: 0.4, ease: SHARED_EASE };
const TEXT_EXIT = { duration: 0.2, ease: SHARED_EASE };

const CELL_LIT = '#e4e4e7';

const TACTILE_CARD_STYLE = {
  boxShadow:
    'inset 0 1px 0 rgba(255,255,255,0.09), inset 0 -2px 0 rgba(0,0,0,0.75), 0 24px 56px -22px rgba(0,0,0,0.95)',
};

const TACTILE_PILL_CLASSES =
  'transition-[transform,box-shadow,background-color,color,border-color] duration-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),inset_0_-2px_0_rgba(0,0,0,0.6),0_4px_12px_-4px_rgba(0,0,0,0.75)] [@media(hover:hover)_and_(pointer:fine)]:hover:scale-[0.985] [@media(hover:hover)_and_(pointer:fine)]:hover:brightness-110 active:scale-[0.96] active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.7)]';

// Track whether the section is on screen so every animation loop pauses off-screen.
const useSectionVisible = (ref) => {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.02 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return visible;
};

// Reusable large Composi node built from the app's real visual language (flat #0e0e10 shell, hairlines, Knob, InstrumentIcon).
const STAGE_KNOBS = [
  ['VOL', 0.8],
  ['TON', 1.0],
  ['WGT', 0.5],
  ['REV', 0.3],
  ['ECH', 0.0],
  ['DRV', 0.0],
];

const LargeNode = ({
  rows,
  cols = 16,
  badge,
  playing = true,
  step = -1,
  activeCell = null,
  sweepCol = -1,
  onCellClick,
  gridOverlay = null,
  className = '',
  children,
}) => (
  <div
    className={cn(
      'w-full max-w-[740px] rounded-xl bg-[#0e0e10] bg-[linear-gradient(180deg,rgba(255,255,255,0.035),transparent_42%)] ring-1 ring-white/[0.09] border-b border-black/80 px-4 sm:px-5 pt-3 pb-3.5 select-none',
      className
    )}
    style={TACTILE_CARD_STYLE}
  >
    <div className="flex items-center justify-between gap-4 pb-2.5 mb-2.5 border-b border-white/[0.06]">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={cn(
            'grid h-8 w-8 shrink-0 place-items-center rounded-full ring-1 transition-colors duration-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),inset_0_-1.5px_0_rgba(0,0,0,0.45)]',
            playing ? 'bg-white/90 text-zinc-950 ring-transparent' : 'bg-white/[0.08] text-white/75 ring-white/10'
          )}
        >
          <svg width="11" height="11" viewBox="0 0 256 256" fill="currentColor" className="ml-px" aria-hidden="true">
            <path d="M232 128a15.9 15.9 0 0 1-7.6 13.5L88.3 224.1A16 16 0 0 1 64 210.3V45.7a16 16 0 0 1 24.3-13.8l136.1 82.6A15.9 15.9 0 0 1 232 128Z" />
          </svg>
        </span>
        {badge && (
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-300 font-semibold">
            {badge}
          </span>
        )}
      </div>
      <div className="hidden sm:flex items-center gap-2.5" aria-hidden="true">
        {STAGE_KNOBS.map(([s, v]) => (
          <Knob key={s} short={s} v={v} />
        ))}
      </div>
    </div>

    <div className="relative space-y-1">
      <AnimatePresence initial={false}>
        {rows.map((row, rIdx) => (
          <motion.div
            key={row.inst + row.label}
            initial={row.enter ? { opacity: 0, transform: 'translateX(-16px)' } : false}
            animate={{ opacity: 1, transform: 'translateX(0px)' }}
            exit={row.enter ? { opacity: 0, transform: 'translateX(-16px)' } : undefined}
            transition={MOVE_TRANSITION}
            className="grid grid-cols-[88px_1fr] sm:grid-cols-[118px_1fr] items-center gap-3"
          >
            <div className="flex items-center justify-between gap-2 pr-1">
              <div className="flex items-center gap-2 min-w-0">
                <InstrumentIcon name={row.inst} size={15} className="text-zinc-300 shrink-0" />
                <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-300 truncate">
                  {row.label}
                </span>
              </div>
              <span className="hidden sm:grid grid-cols-[repeat(4,3px)] auto-rows-[3px] gap-[1.5px] shrink-0" aria-hidden="true">
                {Array.from({ length: Math.min(8, row.steps.length) }, (_, i) => (
                  <span key={i} className="block rounded-full bg-white/30" />
                ))}
              </span>
            </div>

            <div
              className="grid gap-[2px]"
              style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: cols }, (_, c) => {
                const on = row.steps.includes(c);
                const isActive = activeCell && activeCell[0] === rIdx && activeCell[1] === c;
                const isHead = step === c;
                const isSweep = sweepCol === c;
                const CellTag = onCellClick ? 'button' : 'span';
                const fill = isActive ? ACCENT : on ? CELL_LIT : cellOff(c);
                return (
                  <CellTag
                    key={c}
                    type={onCellClick ? 'button' : undefined}
                    onClick={onCellClick ? () => onCellClick(rIdx, c) : undefined}
                    aria-label={onCellClick ? `${row.label} step ${c + 1}` : undefined}
                    className={cn(
                      'block w-full h-5 sm:h-[22px] rounded-[4px] transition-[background-color,box-shadow,transform,filter] duration-200',
                      onCellClick &&
                        'cursor-pointer [@media(hover:hover)_and_(pointer:fine)]:hover:scale-[0.96] [@media(hover:hover)_and_(pointer:fine)]:hover:brightness-110 active:scale-[0.91] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/60'
                    )}
                    style={{
                      background: fill,
                      boxShadow: isActive || on
                        ? 'inset 0 1px 0 rgba(255,255,255,0.42), inset 0 -1.5px 0 rgba(0,0,0,0.45)'
                        : isSweep || isHead
                          ? 'inset 0 0 0 1px rgba(255,255,255,0.35), inset 0 -1px 0 rgba(0,0,0,0.5)'
                          : 'inset 0 1px 0 rgba(255,255,255,0.06), inset 0 -1.5px 0 rgba(0,0,0,0.55)',
                      filter: isSweep && on ? 'brightness(1.15)' : undefined,
                    }}
                  />
                );
              })}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      {gridOverlay && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 grid grid-cols-[88px_1fr] sm:grid-cols-[118px_1fr] gap-3"
        >
          <div />
          <div className="relative h-full w-full">{gridOverlay}</div>
        </div>
      )}
    </div>
    {children}
  </div>
);

// ---------------------------------------------------------------- Feature 1: Pick a style (style list collapses into a node)
const STYLE_TARGET = 4; // Jazz
const STYLE_NODE_ROWS = [
  { label: 'Kick', inst: 'kick', steps: [0, 6, 10] },
  { label: 'Ride', inst: 'ride', steps: [0, 2, 4, 6, 8, 10, 12, 14] },
  { label: 'Bass', inst: 'bass', steps: [0, 4, 8, 12] },
  { label: 'Piano', inst: 'piano', steps: [2, 7, 11, 14] },
];

const VisualStyle = ({ animate }) => {
  const styles = csData.hero.styles;
  const [stepIdx, setStepIdx] = useState(animate ? 0 : STYLE_TARGET);
  const [collapsed, setCollapsed] = useState(!animate);
  const [cycleKey, setCycleKey] = useState(0);

  useEffect(() => {
    if (!animate) {
      setStepIdx(STYLE_TARGET);
      setCollapsed(true);
      return undefined;
    }
    let cur = 0;
    let tCollapse = 0;
    let tReset = 0;
    let iv = 0;

    const startCycle = () => {
      cur = 0;
      setCycleKey((k) => k + 1);
      setStepIdx(0);
      setCollapsed(false);
      clearInterval(iv);
      iv = setInterval(() => {
        cur += 1;
        if (cur <= STYLE_TARGET) {
          setStepIdx(cur);
        }
        if (cur >= STYLE_TARGET) {
          clearInterval(iv);
          tCollapse = setTimeout(() => {
            setCollapsed(true);
            tReset = setTimeout(startCycle, 5200);
          }, 720);
        }
      }, 460);
    };

    startCycle();
    return () => {
      clearInterval(iv);
      clearTimeout(tCollapse);
      clearTimeout(tReset);
    };
  }, [animate]);

  return (
    <div className="w-full flex flex-col items-center justify-center">
      <LayoutGroup id={`style-morph-${cycleKey}`}>
        {!collapsed ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={MOVE_TRANSITION}
            className="w-full max-w-[580px] divide-y divide-white/[0.06] border-y border-white/[0.08]"
          >
            {styles.map((name, i) => {
              const active = i === stepIdx;
              const isTarget = i === STYLE_TARGET;
              return (
                <motion.div
                  key={name}
                  layoutId={isTarget ? 'style-chosen-node' : undefined}
                  transition={MOVE_TRANSITION}
                  className={cn(
                    'flex items-center justify-between px-4 py-1 transition-colors duration-200',
                    active ? 'bg-white/[0.08] text-white' : 'text-zinc-500'
                  )}
                >
                  <span className="font-display text-sm sm:text-base font-medium tracking-tight">
                    {name}
                  </span>
                  <span
                    className={cn(
                      'h-2 w-2 rounded-full transition-opacity duration-150 bg-[#c6f135]',
                      active ? 'opacity-100' : 'opacity-0'
                    )}
                  />
                </motion.div>
              );
            })}
          </motion.div>
        ) : (
          <motion.div
            layoutId="style-chosen-node"
            className="w-full flex justify-center"
            transition={MOVE_TRANSITION}
          >
            <LargeNode rows={STYLE_NODE_ROWS} badge={styles[STYLE_TARGET]} activeCell={[0, 0]} />
          </motion.div>
        )}
      </LayoutGroup>
    </div>
  );
};

// ---------------------------------------------------------------- Feature 2: Press Surprise (pulse once, then left-to-right sweep)
const SURPRISE_SETS = [
  {
    seed: 'Seed 01',
    rows: [
      { label: 'Kick', inst: 'kick', steps: [0, 4, 8, 12] },
      { label: 'Clap', inst: 'clap', steps: [4, 12] },
      { label: 'Hat', inst: 'hat', steps: [2, 6, 10, 14] },
      { label: 'Bass', inst: 'bass', steps: [0, 3, 6, 10, 14] },
    ],
  },
  {
    seed: 'Seed 02',
    rows: [
      { label: 'Kick', inst: 'kick', steps: [0, 3, 8, 11] },
      { label: 'Clap', inst: 'clap', steps: [4, 12, 15] },
      { label: 'Hat', inst: 'hat', steps: [0, 2, 4, 8, 10, 12] },
      { label: 'Bass', inst: 'bass', steps: [0, 5, 8, 13] },
    ],
  },
  {
    seed: 'Seed 03',
    rows: [
      { label: 'Kick', inst: 'kick', steps: [0, 6, 10] },
      { label: 'Clap', inst: 'clap', steps: [4, 12] },
      { label: 'Hat', inst: 'hat', steps: [1, 5, 9, 13, 15] },
      { label: 'Bass', inst: 'bass', steps: [0, 2, 7, 10, 12, 14] },
    ],
  },
];

const COLS = 16;

const VisualSurprise = ({ animate, blip }) => {
  const [prevIdx, setPrevIdx] = useState(0);
  const [nextIdx, setNextIdx] = useState(animate ? 1 : 0);
  const [sweepCol, setSweepCol] = useState(animate ? -1 : COLS);
  const [pulsing, setPulsing] = useState(false);
  const timersRef = useRef({ pulse: 0, raf: 0 });
  const nextIdxRef = useRef(animate ? 1 : 0);

  const clearSequence = () => {
    clearTimeout(timersRef.current.pulse);
    cancelAnimationFrame(timersRef.current.raf);
  };

  const runSequence = (targetNextIdx) => {
    clearSequence();
    setPulsing(true);
    setSweepCol(-1);

    // Pulse the Surprise pill and icon once, then sweep left-to-right across the 16 columns.
    timersRef.current.pulse = setTimeout(() => {
      setPulsing(false);
      const start = performance.now();
      const sweepMs = 1120;
      const tick = (now) => {
        const p = Math.min(1, (now - start) / sweepMs);
        const col = Math.floor(p * COLS);
        setSweepCol(col);
        if (p < 1) {
          timersRef.current.raf = requestAnimationFrame(tick);
        } else {
          setPrevIdx(targetNextIdx);
          setSweepCol(COLS);
        }
      };
      timersRef.current.raf = requestAnimationFrame(tick);
    }, 520);
  };

  useEffect(() => {
    if (!animate) {
      clearSequence();
      setPulsing(false);
      setPrevIdx(nextIdxRef.current);
      setSweepCol(COLS);
      return undefined;
    }
    setPrevIdx(0);
    setNextIdx(1);
    nextIdxRef.current = 1;
    runSequence(1);
    return clearSequence;
  }, [animate]);

  const handleTrigger = () => {
    const upcoming = (nextIdxRef.current + 1) % SURPRISE_SETS.length;
    if (blip) blip(upcoming);
    setPrevIdx(nextIdxRef.current);
    setNextIdx(upcoming);
    nextIdxRef.current = upcoming;
    runSequence(upcoming);
  };

  const prevSet = SURPRISE_SETS[prevIdx];
  const nextSet = SURPRISE_SETS[nextIdx];
  const mergedRows = nextSet.rows.map((row, rIdx) => {
    const oldSteps = prevSet.rows[rIdx]?.steps || [];
    const steps = [];
    for (let c = 0; c < COLS; c += 1) {
      const useNext = c <= sweepCol;
      if ((useNext ? row.steps : oldSteps).includes(c)) steps.push(c);
    }
    return { label: row.label, inst: row.inst, steps };
  });

  const shownSeed = sweepCol >= COLS ? nextSet.seed : prevSet.seed;

  return (
    <div className="w-full flex flex-col items-center gap-3.5">
      <div className="flex items-center gap-4">
        <motion.button
          type="button"
          onClick={handleTrigger}
          animate={{ transform: pulsing ? 'scale(1.06)' : 'scale(1)' }}
          transition={MOVE_TRANSITION}
          className={cn(
            'inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-mono text-xs uppercase tracking-[0.18em] ring-1 cursor-pointer',
            TACTILE_PILL_CLASSES,
            pulsing
              ? 'bg-zinc-800 text-white ring-white/40 font-semibold'
              : 'bg-zinc-900 text-zinc-200 ring-white/15 [@media(hover:hover)_and_(pointer:fine)]:hover:ring-white/35'
          )}
        >
          <motion.span
            className="inline-flex"
            animate={{ transform: pulsing ? 'scale(1.22)' : 'scale(1)' }}
            transition={MOVE_TRANSITION}
          >
            <Sparkle size={14} weight="fill" className="text-[#c6f135]" aria-hidden="true" />
          </motion.span>
          <span>Surprise</span>
        </motion.button>
        <span className="font-mono text-xs uppercase tracking-widest text-zinc-400">
          {shownSeed}
        </span>
      </div>

      <LargeNode rows={mergedRows} sweepCol={sweepCol < COLS ? sweepCol : -1} />
    </div>
  );
};

// ---------------------------------------------------------------- Feature 3: Edit the notes (cursor edits cells)
const EDIT_ROWS_META = [
  { label: 'Kick', inst: 'kick' },
  { label: 'Clap', inst: 'clap' },
  { label: 'Hat', inst: 'hat' },
  { label: 'Bass', inst: 'bass' },
  { label: 'Pad', inst: 'pad' },
  { label: 'Lead', inst: 'lead' },
];
const EDIT_SEQ = [
  [0, 0],
  [0, 8],
  [1, 4],
  [1, 12],
  [2, 2],
  [2, 10],
  [3, 3],
  [3, 11],
  [4, 6],
  [5, 14],
];

const VisualEditNotes = ({ animate, blip }) => {
  const [cells, setCells] = useState(() => (animate ? [EDIT_SEQ[0]] : EDIT_SEQ));
  const [cursor, setCursor] = useState(() => EDIT_SEQ[animate ? 0 : EDIT_SEQ.length - 1]);

  useEffect(() => {
    if (!animate) {
      setCells(EDIT_SEQ);
      setCursor(EDIT_SEQ[EDIT_SEQ.length - 1]);
      return undefined;
    }
    let idx = 1;
    setCells([EDIT_SEQ[0]]);
    setCursor(EDIT_SEQ[0]);
    const iv = setInterval(() => {
      idx = idx >= EDIT_SEQ.length ? 1 : idx + 1;
      const slice = EDIT_SEQ.slice(0, idx);
      setCells(slice);
      setCursor(slice[slice.length - 1]);
    }, 720);
    return () => clearInterval(iv);
  }, [animate]);

  const toggleCell = (r, c) => {
    if (blip) blip(r);
    setCursor([r, c]);
    setCells((prev) => {
      const exists = prev.some(([rr, cc]) => rr === r && cc === c);
      return exists ? prev.filter(([rr, cc]) => !(rr === r && cc === c)) : [...prev, [r, c]];
    });
  };

  const rows = EDIT_ROWS_META.map((m, r) => ({
    ...m,
    steps: cells.filter(([rr]) => rr === r).map(([, cc]) => cc),
  }));

  const [curR, curC] = cursor;
  const xPct = ((curC + 0.5) / 16) * 100;
  const yPct = ((curR + 0.5) / EDIT_ROWS_META.length) * 100;

  return (
    <div className="w-full flex flex-col items-center">
      <LargeNode
        rows={rows}
        activeCell={cursor}
        onCellClick={toggleCell}
        badge="Click any cell"
        gridOverlay={
          <motion.div
            animate={{ left: `${xPct}%`, top: `${yPct}%` }}
            transition={MOVE_TRANSITION}
            className="absolute -translate-x-1/2 -translate-y-1/2"
          >
            <span className="block h-5 w-5 rounded-full border-2 border-white/85 bg-white/15 shadow-[0_0_12px_rgba(255,255,255,0.35)]" />
            <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full bg-white" />
          </motion.div>
        }
      />
    </div>
  );
};

// ---------------------------------------------------------------- Feature 4: Shape the sound (knobs sweep at 3 s per sweep)
const KNOB_META = [
  { short: 'VOL', name: 'Volume', base: 0.8, min: 0.35, max: 0.92, phase: 0.0 },
  { short: 'TON', name: 'Tone', base: 0.74, min: 0.25, max: 0.9, phase: 0.18 },
  { short: 'WGT', name: 'Weight', base: 0.56, min: 0.2, max: 0.85, phase: 0.36 },
  { short: 'REV', name: 'Reverb', base: 0.42, min: 0.14, max: 0.82, phase: 0.54 },
  { short: 'ECH', name: 'Echo', base: 0.34, min: 0.12, max: 0.78, phase: 0.72 },
  { short: 'DRV', name: 'Drive', base: 0.28, min: 0.1, max: 0.76, phase: 0.9 },
];

const A0 = -135;
const A1 = 135;
const SWEEP_MS = 3000;
const polar = (deg, r) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [24 + r * Math.cos(a), 24 + r * Math.sin(a)];
};
const arcPath = (from, to) => {
  const [x0, y0] = polar(from, 17);
  const [x1, y1] = polar(to, 17);
  return `M${x0} ${y0}A17 17 0 ${to - from > 180 ? 1 : 0} 1 ${x1} ${y1}`;
};
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const VisualShapeSound = ({ animate, blip }) => {
  const [vals, setVals] = useState(() => KNOB_META.map((k) => k.base));
  const [activeDial, setActiveDial] = useState(0);

  useEffect(() => {
    if (!animate) {
      setVals(KNOB_META.map((k) => k.base));
      return undefined;
    }
    let raf = 0;
    const t0 = performance.now();
    const loop = (now) => {
      const elapsed = now - t0;
      setVals(
        KNOB_META.map((k) => {
          const cyclePos = (elapsed / SWEEP_MS + k.phase) % 2;
          const u = cyclePos <= 1 ? cyclePos : 2 - cyclePos;
          const eased = easeInOutCubic(u);
          return k.min + (k.max - k.min) * eased;
        })
      );
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [animate]);

  return (
    <div className="w-full max-w-[780px] mx-auto overflow-visible">
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-4 sm:gap-5 border-y border-white/[0.08] py-4 px-3 overflow-visible">
        {KNOB_META.map((k, i) => {
          const v = vals[i];
          const deg = A0 + v * (A1 - A0);
          const [kx, ky] = polar(deg, 8.5);
          const isAccent = i === activeDial;
          return (
            <button
              key={k.short}
              type="button"
              onClick={() => {
                if (blip) blip(i);
                setActiveDial(i);
              }}
              className="group flex flex-col items-center gap-2.5 py-2 px-1 rounded-lg cursor-pointer transition-transform duration-200 [@media(hover:hover)_and_(pointer:fine)]:hover:scale-[0.98] active:scale-[0.95] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/40"
            >
              <div
                className="relative grid place-items-center rounded-full p-1 bg-zinc-950/60"
                style={{
                  boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.08), inset 0 -2px 0 rgba(0,0,0,0.8), 0 8px 16px -8px rgba(0,0,0,0.9)',
                }}
              >
                <svg viewBox="0 0 48 48" overflow="visible" className="w-16 h-16 sm:w-[72px] sm:h-[72px]" aria-hidden="true">
                  <path
                    d={arcPath(A0, A1)}
                    fill="none"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  {v > 0.01 && (
                    <path
                      d={arcPath(A0, deg)}
                      fill="none"
                      stroke="rgba(255,255,255,0.82)"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                  )}
                  <circle
                    cx="24"
                    cy="24"
                    r="11"
                    fill="#141417"
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth="1"
                  />
                  <line
                    x1="24"
                    y1="24"
                    x2={kx}
                    y2={ky}
                    stroke="#ffffff"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  {isAccent && <circle cx={kx} cy={ky} r="1.8" fill={ACCENT} />}
                </svg>
              </div>
              <div className="text-center space-y-0.5">
                <div className="font-mono text-xs font-bold tracking-widest text-white">
                  {k.short}
                </div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                  {k.name}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- Feature 5: Add instruments (instrument rows slide in)
const INST_POOL = [
  { label: 'Kick', inst: 'kick', steps: [0, 4, 8, 12] },
  { label: 'Hat', inst: 'hat', steps: [2, 6, 10, 14] },
  { label: 'Bass', inst: 'bass', steps: [0, 3, 8, 11] },
  { label: 'Piano', inst: 'piano', steps: [4, 10, 14] },
  { label: 'Flute', inst: 'flute', steps: [2, 7, 13] },
  { label: 'Sitar', inst: 'sitar', steps: [1, 5, 9, 15] },
];

const VisualAddInstruments = ({ animate, blip }) => {
  const [visibleCount, setVisibleCount] = useState(animate ? 2 : INST_POOL.length);

  useEffect(() => {
    if (!animate) {
      setVisibleCount(INST_POOL.length);
      return undefined;
    }
    setVisibleCount(2);
    const iv = setInterval(() => {
      setVisibleCount((n) => (n >= INST_POOL.length ? 2 : n + 1));
    }, 1360);
    return () => clearInterval(iv);
  }, [animate]);

  const activeRows = INST_POOL.slice(0, visibleCount).map((r) => ({ ...r, enter: true }));
  const lastRowIdx = activeRows.length - 1;
  const activeCell = lastRowIdx >= 0 ? [lastRowIdx, activeRows[lastRowIdx].steps[0]] : null;

  return (
    <div className="w-full max-w-[780px] mx-auto flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {INST_POOL.map((item, idx) => {
          const added = idx < visibleCount;
          return (
            <button
              key={item.inst}
              type="button"
              onClick={() => {
                if (blip) blip(idx);
                setVisibleCount(idx + 1);
              }}
              className={cn(
                'inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-xs ring-1 cursor-pointer',
                TACTILE_PILL_CLASSES,
                added
                  ? 'bg-white/[0.12] text-white ring-white/30'
                  : 'bg-zinc-900 text-zinc-400 ring-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:ring-white/25'
              )}
            >
              <InstrumentIcon name={item.inst} size={14} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex justify-center">
        <LargeNode rows={activeRows} badge={`${visibleCount} rows`} activeCell={activeCell} />
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- Feature 6: Chain phases (horizontal film strip under fixed playhead)
const PHASES = [
  {
    name: 'Intro',
    rows: [
      { inst: 'kick', steps: [0, 4] },
      { inst: 'hat', steps: [2, 6] },
      { inst: 'piano', steps: [0, 3, 7] },
    ],
  },
  {
    name: 'Drop',
    rows: [
      { inst: 'kick', steps: [0, 2, 4, 6] },
      { inst: 'clap', steps: [1, 3, 5, 7] },
      { inst: 'bass', steps: [0, 4, 6] },
    ],
  },
  {
    name: 'Break',
    rows: [
      { inst: 'pad', steps: [0, 6] },
      { inst: 'flute', steps: [2, 5] },
      { inst: 'bass', steps: [1, 4, 7] },
    ],
  },
];

const CARD_W = 228;
const CARD_GAP = 18;

const VisualChainPhases = ({ animate, blip }) => {
  const [activePhase, setActivePhase] = useState(animate ? 0 : 1);

  useEffect(() => {
    if (!animate) {
      setActivePhase(1);
      return undefined;
    }
    const iv = setInterval(() => {
      setActivePhase((p) => (p + 1) % PHASES.length);
    }, 1900);
    return () => clearInterval(iv);
  }, [animate]);

  const offsetPx = -(activePhase * (CARD_W + CARD_GAP) + CARD_W / 2);

  return (
    <div className="relative w-full max-w-[740px] mx-auto overflow-hidden pt-5 pb-2.5">
      {/* Fixed playhead line at center */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0.5 bottom-0 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center"
      >
        <span className="h-2.5 w-2.5 rounded-full bg-[#c6f135] shadow-[0_0_10px_rgba(198,241,53,0.75)]" />
        <span className="w-[1.5px] flex-1 bg-white/30" />
        <span className="h-1.5 w-1.5 rounded-full bg-white/40" />
      </div>

      {/* Edge fade masks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-16 z-10 bg-gradient-to-r from-[#09090a] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-16 z-10 bg-gradient-to-l from-[#09090a] to-transparent"
      />

      {/* Film strip sliding horizontally under the fixed playhead */}
      <div className="relative left-1/2">
        <motion.div
          className="flex items-center"
          style={{ gap: `${CARD_GAP}px` }}
          animate={{ transform: `translateX(${offsetPx}px)` }}
          transition={MOVE_TRANSITION}
        >
          {PHASES.map((phase, idx) => {
            const isLit = idx === activePhase;
            return (
              <button
                key={phase.name}
                type="button"
                onClick={() => {
                  if (blip) blip(idx);
                  setActivePhase(idx);
                }}
                style={{
                  width: `${CARD_W}px`,
                  ...TACTILE_CARD_STYLE,
                }}
                className={cn(
                  'shrink-0 rounded-xl bg-[#0e0e10] bg-[linear-gradient(180deg,rgba(255,255,255,0.04),transparent_42%)] p-3.5 text-left border-b border-black/80 cursor-pointer transition-[opacity,transform,box-shadow] duration-200 [@media(hover:hover)_and_(pointer:fine)]:hover:brightness-110 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/50',
                  isLit
                    ? 'opacity-100 scale-100 ring-1 ring-white/35'
                    : 'opacity-45 scale-95 ring-1 ring-white/10'
                )}
              >
                <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-white/[0.06]">
                  <span
                    className={cn(
                      'font-mono text-xs uppercase tracking-[0.2em] font-semibold transition-colors duration-200',
                      isLit ? 'text-white' : 'text-zinc-400'
                    )}
                  >
                    {phase.name}
                  </span>
                  <span
                    className={cn(
                      'h-2 w-2 rounded-full transition-colors duration-200',
                      isLit ? 'bg-white' : 'bg-white/20'
                    )}
                  />
                </div>
                <div className="space-y-1.5">
                  {phase.rows.map((r) => (
                    <div key={r.inst} className="flex items-center gap-2">
                      <InstrumentIcon
                        name={r.inst}
                        size={13}
                        className={isLit ? 'text-zinc-200 shrink-0' : 'text-zinc-500 shrink-0'}
                      />
                      <div className="grid grid-cols-8 gap-[2.5px] flex-1">
                        {Array.from({ length: 8 }, (_, ci) => {
                          const on = r.steps.includes(ci);
                          return (
                            <span
                              key={ci}
                              className="h-3 rounded-[2px] transition-colors duration-200"
                              style={{
                                background: on ? (isLit ? CELL_LIT : '#52525b') : '#1c1c21',
                                boxShadow: on
                                  ? 'inset 0 1px 0 rgba(255,255,255,0.3), inset 0 -1px 0 rgba(0,0,0,0.45)'
                                  : 'inset 0 1px 0 rgba(255,255,255,0.04)',
                              }}
                            />
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </button>
            );
          })}
        </motion.div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- Feature 7: Keep the song (a save ring fills)
const RING_R = 72;
const RING_C = 2 * Math.PI * RING_R;

const VisualKeepSong = ({ animate }) => {
  const [pct, setPct] = useState(animate ? 0 : 100);

  useEffect(() => {
    if (!animate) {
      setPct(100);
      return undefined;
    }
    setPct(0);
    let raf = 0;
    const start = performance.now();
    const dur = 2300;
    const step = (now) => {
      const p = Math.min(100, ((now - start) / dur) * 100);
      setPct(p);
      if (p < 100) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [animate]);

  const saved = pct >= 99.5;
  const dashOffset = RING_C * (1 - pct / 100);

  return (
    <div className="w-full flex flex-col items-center justify-center gap-4">
      <div className="relative grid place-items-center w-44 h-44">
        <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle
            cx="90"
            cy="90"
            r={RING_R}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="5"
          />
          <circle
            cx="90"
            cy="90"
            r={RING_R}
            fill="none"
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={RING_C}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-center">
          {saved ? (
            <Check size={26} weight="bold" className="text-[#c6f135]" aria-hidden="true" />
          ) : (
            <FloppyDisk size={26} weight="duotone" className="text-zinc-300" aria-hidden="true" />
          )}
          <span className="font-mono text-xs text-white/90">song.composi.json</span>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400">
            {saved ? 'Saved' : 'Saving'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-5 font-mono text-xs uppercase tracking-widest text-zinc-500">
        <span className={saved ? 'text-white' : undefined}>Autosave</span>
        <span className="text-white/20">·</span>
        <span className={saved ? 'text-zinc-200' : undefined}>Save</span>
        <span className="text-white/20">·</span>
        <span>Open</span>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- Feature 8: Export a WAV (waveform draws)
const WAVE_BARS = [
  18, 34, 52, 42, 74, 92, 66, 46, 80, 96, 60, 38, 70, 98, 86, 52, 68, 94, 78, 44,
  62, 88, 72, 40, 76, 90, 54, 32, 64, 84, 58, 36, 50, 72, 46, 28,
];

const DOT_COLS = 64;
const DOT_ROWS = 11;
const DOT_RENDER_MS = 2400;

// A dotted waveform. A lime head sweeps left to right and lifts each column of dots into the wave. When it finishes, the wave keeps a slow ripple.
const DotWave = ({ animate, onReady }) => {
  const cv = useRef(null);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    const c = cv.current;
    if (!c) return undefined;
    const g = c.getContext('2d');
    if (!g) return undefined;
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let w = 0;
    let h = 0;
    let t0 = 0;
    let doneSent = false;
    const still = !animate || reduced;

    const shape = (col) => {
      const x = (col / (DOT_COLS - 1)) * (WAVE_BARS.length - 1);
      const a = Math.floor(x);
      const b = Math.min(WAVE_BARS.length - 1, a + 1);
      return (WAVE_BARS[a] + (WAVE_BARS[b] - WAVE_BARS[a]) * (x - a)) / 100;
    };

    const size = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * dpr;
      c.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now) => {
      if (!t0) t0 = now;
      const prog = still ? 1 : Math.min(1, (now - t0) / DOT_RENDER_MS);
      const clock = (now - t0) / 1000;
      g.clearRect(0, 0, w, h);
      const padX = 8;
      const stepX = (w - padX * 2) / (DOT_COLS - 1);
      const stepY = Math.min(stepX * 1.15, (h - 8) / (DOT_ROWS - 1));
      const mid = (DOT_ROWS - 1) / 2;
      const r = Math.max(1.4, Math.min(stepX, stepY) * 0.2);
      const headCol = prog * (DOT_COLS - 1);
      for (let col = 0; col < DOT_COLS; col += 1) {
        const x = padX + col * stepX;
        const reached = col <= headCol;
        const ripple = prog >= 1 && !still ? 0.9 + 0.1 * Math.sin(col * 0.45 - clock * 2.6) : 1;
        // A column lifts smoothly as the head passes it.
        const lift = reached ? Math.min(1, (headCol - col) / 5 + 0.15) : 0;
        const amp = shape(col) * ripple * lift * mid;
        const isHead = prog < 1 && Math.abs(col - headCol) < 1.2;
        for (let row = 0; row < DOT_ROWS; row += 1) {
          const d = Math.abs(row - mid);
          const on = d <= amp + 0.35;
          const y = h / 2 + (row - mid) * stepY;
          if (on) {
            const edge = Math.max(0, 1 - d / (mid + 0.5));
            g.fillStyle = isHead ? '#c6f135' : `rgba(250,247,242,${(0.45 + 0.5 * edge).toFixed(3)})`;
            g.beginPath();
            g.arc(x, y, r * (isHead ? 1.25 : 1), 0, Math.PI * 2);
            g.fill();
          } else if (d < 0.5) {
            g.fillStyle = 'rgba(250,247,242,0.16)';
            g.beginPath();
            g.arc(x, y, r * 0.8, 0, Math.PI * 2);
            g.fill();
          } else if (!reached) {
            g.fillStyle = 'rgba(250,247,242,0.05)';
            g.beginPath();
            g.arc(x, y, r * 0.6, 0, Math.PI * 2);
            g.fill();
          }
        }
      }
      if (prog >= 1 && !doneSent) {
        doneSent = true;
        onReadyRef.current?.();
      }
      if (!still || !doneSent) raf = requestAnimationFrame(draw);
    };

    size();
    const ro = new ResizeObserver(() => { size(); if (still) draw(performance.now()); });
    ro.observe(c);
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [animate]);

  return <canvas ref={cv} className="block w-full h-28 sm:h-36" aria-hidden="true" />;
};

const VisualExportWav = ({ animate }) => {
  const [ready, setReady] = useState(!animate);

  useEffect(() => {
    setReady(!animate);
  }, [animate]);

  return (
    <div className="w-full max-w-[780px] mx-auto flex flex-col items-center gap-5">
      <div className="w-full px-2">
        <DotWave animate={animate} onReady={() => setReady(true)} />
      </div>

      <div className="flex items-center gap-4">
        <span
          className={cn(
            'inline-flex items-center gap-2 rounded-lg px-4 py-2 font-mono text-xs uppercase tracking-wider',
            TACTILE_PILL_CLASSES,
            'duration-200',
            ready
              ? 'bg-white text-zinc-950 font-bold opacity-100 translate-y-0'
              : 'bg-zinc-900 text-zinc-500 ring-1 ring-white/10 opacity-75 translate-y-0.5'
          )}
        >
          <DownloadSimple
            size={15}
            weight="bold"
            className={ready ? 'text-zinc-950' : 'text-zinc-500'}
            aria-hidden="true"
          />
          <span>Download WAV</span>
          {ready && <span className="h-1.5 w-1.5 rounded-full bg-[#c6f135]" aria-hidden="true" />}
        </span>
        <span className="font-mono text-[11px] uppercase tracking-widest text-zinc-400">
          {ready ? 'Audio ready' : 'Rendering'}
        </span>
      </div>
    </div>
  );
};

const VISUALS = [
  VisualStyle,
  VisualSurprise,
  VisualEditNotes,
  VisualShapeSound,
  VisualAddInstruments,
  VisualChainPhases,
  VisualKeepSong,
  VisualExportWav,
];

// ---------------------------------------------------------------- Exported chapter: How it works
export const WorksChapter = () => {
  const d = csData.works;
  const items = d.items;
  const reduced = usePrefersReducedMotion();
  const blip = useBlip();
  const sectionRef = useRef(null);
  const visible = useSectionVisible(sectionRef);

  const pin = usePinCentered(items.length, 45, false);
  const [settledStep, setSettledStep] = useState(0);
  useEffect(() => {
    if (!pin.pinned) return;
    if (pin.now < 0) {
      setSettledStep(0);
    } else if (pin.settled) {
      setSettledStep(pin.now);
    }
  }, [pin.pinned, pin.settled, pin.now]);
  const active = pin.pinned ? settledStep : Math.max(0, pin.now);
  const [, title, line] = items[active] || items[0];
  const ActiveVisual = VISUALS[active] || VISUALS[0];

  // Progress along the 8 dots (0 at step 0, 1 at step 7) synced with scroll p.
  const beamPct = Math.max(0, Math.min(1, (pin.p * items.length - 0.5) / (items.length - 1)));
  const canAnimate = !reduced && visible && (!pin.pinned || pin.settled);

  return (
    <section
      id="cs-works"
      ref={sectionRef}
      className="border-b border-zinc-800 text-white"
    >
      <div {...pin.trackProps}>
        <div
          {...pin.stageProps}
          className={
            pin.pinned
              ? `${pin.stageProps.className} gap-4 overflow-hidden`
              : 'py-12 space-y-10'
          }
        >
          {/* Section heading */}
          <div className="space-y-2 max-w-3xl shrink-0">
            <Kicker>{d.kicker}</Kicker>
            <h2 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-white">
              {d.title}
            </h2>
          </div>

          {pin.pinned ? (
            <div className="relative min-h-0 flex items-stretch gap-6 sm:gap-10">
              {/* Thin tracing line along the left edge with clickable dots (Aceternity tracing-beam / timeline) */}
              <div
                className="relative w-8 shrink-0 flex flex-col items-center justify-between py-4"
                role="tablist"
                aria-label="How it works features"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-6 bottom-6 left-1/2 -translate-x-1/2 w-[2px] bg-white/10 overflow-hidden rounded-full"
                >
                  <motion.div
                    className="w-full origin-top rounded-full bg-gradient-to-b from-white/25 via-white/60 to-white/85"
                    style={{ height: `${beamPct * 100}%` }}
                  />
                </div>

                {items.map(([, itemTitle], i) => {
                  const isNow = i === active;
                  const isLit = i <= active;
                  return (
                    <button
                      key={itemTitle}
                      type="button"
                      role="tab"
                      aria-selected={isNow}
                      aria-label={itemTitle}
                      onClick={() => {
                        blip(i);
                        pin.jump(i);
                      }}
                      className="group relative z-10 grid h-7 w-7 place-items-center cursor-pointer focus-visible:outline-none"
                    >
                      <span
                        className={cn(
                          'block h-2 w-2 rounded-full transition-[transform,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]',
                          isNow
                            ? 'scale-150 bg-white shadow-[0_0_10px_rgba(255,255,255,0.45)] ring-[3px] ring-white/15'
                            : isLit
                              ? 'bg-zinc-400'
                              : 'bg-zinc-700 [@media(hover:hover)_and_(pointer:fine)]:group-hover:bg-zinc-500'
                        )}
                      />
                    </button>
                  );
                })}
              </div>

              {/* One centred group: illustration + explainer text tucked directly below within 12 px */}
              <div className="relative flex-1 min-w-0 flex flex-col items-center justify-center">
                <div className="flex flex-col items-center gap-2.5 w-full max-w-[780px] mx-auto">
                  <div className="relative w-full h-[250px] sm:h-[280px] flex items-end justify-center">
                    <AnimatePresence mode="sync" initial={false}>
                      <motion.div
                        key={active}
                        initial={{ opacity: 0, transform: 'scale(0.96)' }}
                        animate={{ opacity: 1, transform: 'scale(1)', transition: STAGE_ENTER }}
                        exit={{ opacity: 0, transform: 'scale(0.95)', transition: STAGE_EXIT }}
                        className="absolute inset-0 flex items-end justify-center px-2"
                      >
                        <ActiveVisual animate={canAnimate} blip={blip} />
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {/* Feature explainer directly under the illustration (gap <= 12 px) */}
                  <div className="relative w-full flex flex-col items-center text-center">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={active}
                        initial={{ opacity: 0, transform: 'translateY(10px)' }}
                        animate={{ opacity: 1, transform: 'translateY(0px)', transition: TEXT_ENTER }}
                        exit={{ opacity: 0, transform: 'translateY(-6px)', transition: TEXT_EXIT }}
                        className="relative flex flex-col items-center gap-1.5 max-w-2xl"
                      >
                        <span aria-hidden="true" className="block h-3" />
                        <h3 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
                          {title}
                        </h3>
                        <p className="text-base sm:text-xl text-zinc-300 leading-snug">
                          {line}
                        </p>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Unpinned fallback: static illustration with explainer text directly below (gap <= 12 px) */
            <ol className="relative space-y-14 pl-6 sm:pl-10 border-l border-white/10">
              {items.map(([, t, l], i) => {
                const StaticVisual = VISUALS[i] || VISUALS[0];
                return (
                  <li key={t} className="relative flex flex-col items-center">
                    <span
                      aria-hidden="true"
                      className="absolute -left-[29px] sm:-left-[45px] top-2 h-2.5 w-2.5 rounded-full bg-zinc-400"
                    />
                    <div className="w-full max-w-[780px] flex flex-col items-center gap-2.5">
                      <div className="w-full flex justify-center">
                        <StaticVisual animate={false} blip={blip} />
                      </div>
                      <div className="flex flex-col items-center text-center gap-1.5 max-w-2xl">
                        <span className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-400 leading-none">
                          {String(i + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
                        </span>
                        <h3 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                          {t}
                        </h3>
                        <p className="text-sm sm:text-base text-zinc-300 leading-snug">{l}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
};
