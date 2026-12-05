import React, { useEffect, useRef, useState } from 'react';
import { ArrowSquareOut } from '@phosphor-icons/react';
import { csData } from '../../data/composiStoryData';
import { usePrefersReducedMotion, useTypedLines } from '../../utils/aboutMotion';
import { ComposiNode } from './ComposiNode';
import { AsciiBg } from './AsciiBg';
import { WireKeys } from './WireKeys';
import './composi-story.css';

// ---------------------------------------------------------------- preloader: 16 empty cells, a lime playhead runs one bar and fills each cell
export const CS_PRELOAD_MS = 1200;
const GLYPHS = ' .:-=+*#%@';
export const GridPreloader = ({ onDone }) => {
  const [step, setStep] = useState(-1);
  const [lift, setLift] = useState(false);
  useEffect(() => {
    const iv = setInterval(() => setStep((s) => Math.min(16, s + 1)), 56); // 16 steps in 0.9 s
    const t1 = setTimeout(() => setLift(true), 900);
    const t2 = setTimeout(onDone, CS_PRELOAD_MS);
    return () => { clearInterval(iv); clearTimeout(t1); clearTimeout(t2); };
  }, [onDone]);
  return (
    <div className="cs-pre bg-[#FAF7F2] dark:bg-[#0C0C0E]" data-lift={lift || undefined} role="status" aria-label="Loading Composi">
      <div className="flex gap-1">
        {Array.from({ length: 16 }, (_, i) => (
          <span key={i} className="cs-cell" data-on={i < step || undefined} data-head={i === step || undefined}>{GLYPHS[Math.min(GLYPHS.length - 1, Math.floor((i / 15) * (GLYPHS.length - 1)))]}</span>
        ))}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- 1 Overview: a full-screen hero. A 3D node card tilts flat as you scroll (structure from Aceternity UI "Container Scroll Animation", rewritten on rect progress).
const HERO_ROWS = [
  { label: 'KIK', dots: 1, steps: [0, 4, 8, 12] },
  { label: 'CLP', dots: 1, steps: [4, 12] },
  { label: 'HAT', dots: 1, steps: [2, 6, 10, 14] },
  { label: 'BAS', dots: 2, steps: [2, 3, 6, 10, 11, 14] },
  { label: 'LED', dots: 3, steps: [0, 3, 6, 8, 11, 13] },
];
export const Kicker = ({ children }) => (
  <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-zinc-500 font-bold"><span className="text-lime-600 dark:text-[#c6f135]">&rsaquo;</span><span>{children}</span></div>
);
const clamp = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => 1 - Math.pow(1 - t, 3);

export const StoryHero = ({ go }) => {
  const h = csData.hero;
  const reduced = usePrefersReducedMotion();
  const track = useRef(null);
  const [p, setP] = useState(reduced ? 1 : 0);
  const [step, setStep] = useState(-1);
  const [typed] = useTypedLines([h.sentence], go, 28);
  // Scroll progress of the tall track, from its rect. Zoom-safe: no ScrollTrigger pin.
  useEffect(() => {
    if (reduced) return undefined;
    const box = track.current?.closest('.overflow-y-auto');
    if (!box) return undefined;
    let raf = 0; let last = -1;
    const run = () => {
      raf = 0;
      const r = track.current.getBoundingClientRect(); const sr = box.getBoundingClientRect();
      const v = clamp((sr.top - r.top) / Math.max(1, r.height - sr.height));
      if (Math.abs(v - last) > 0.002) { last = v; setP(v); }
    };
    const tick = () => { if (!raf) raf = requestAnimationFrame(run); };
    box.addEventListener('scroll', tick, { passive: true }); window.addEventListener('resize', tick); tick();
    return () => { box.removeEventListener('scroll', tick); window.removeEventListener('resize', tick); cancelAnimationFrame(raf); };
  }, [reduced]);
  useEffect(() => {
    if (!go || reduced) return undefined;
    const iv = setInterval(() => setStep((x) => (x + 1) % 16), 140);
    return () => clearInterval(iv);
  }, [go, reduced]);
  const e = ease(clamp(p / 0.85));
  const marks = h.marks || [];
  const marksRe = marks.length ? new RegExp(`(${marks.map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`) : null;
  const parts = marksRe ? typed.split(marksRe) : [typed];
  return (
    <header id="cs-header" ref={track} className={`relative ${go ? 'cs-go' : ''}`} style={{ height: reduced ? 'calc(100vh / 0.85)' : 'calc(240vh / 0.85)' }}>
      <div className="cs-expand sticky top-0 overflow-hidden bg-[#09090a] text-white" style={{ height: 'calc(100vh / 0.85)', backgroundImage: 'radial-gradient(70% 55% at 50% 105%, rgba(198,241,53,0.13), transparent 70%), radial-gradient(50% 40% at 50% -10%, rgba(255,255,255,0.05), transparent 70%)' }} data-go={go || undefined}>
        <AsciiBg reduced={reduced} />
        <WireKeys t={reduced ? 1 : (go ? 1 : 0.35) * (1 - clamp((p - 0.72) / 0.28))} reduced={reduced} />
        <div className="absolute inset-x-0 top-0 pt-[150px] sm:pt-[195px] flex flex-col items-center text-center px-6" style={{ transform: `translateY(${-e * 16}vh)`, opacity: reduced ? 1 : 1 - clamp((p - 0.45) / 0.35) }}>
          <div className="cs-rise font-mono text-[11px] uppercase tracking-[0.25em] text-white/50" style={{ '--d': '450ms' }}><span className="text-[#c6f135]">&rsaquo; {h.kicker}</span><span className="mx-3 text-white/20">/</span><span>{h.sub}</span></div>
          <h1 className="cs-rise font-display tracking-tight leading-[0.9] mt-5" style={{ '--d': '550ms', fontSize: 'clamp(3.5rem, 9vw, 7.5rem)', fontWeight: 300 }}>{h.title}</h1>
          <p className="font-serif text-2xl sm:text-4xl leading-[1.2] max-w-3xl mt-6 min-h-[6rem] sm:min-h-[8.25rem] text-zinc-200" aria-label={h.sentence}><span aria-hidden="true">{parts.map((q, i) => (marks.includes(q) ? <span key={i} className="text-[#c6f135]">{q}</span> : <React.Fragment key={i}>{q}</React.Fragment>))}</span></p>
          <div className="cs-rise flex flex-wrap items-center justify-center gap-x-6 gap-y-3 mt-9" style={{ '--d': '800ms' }}>
            <a href={csData.liveUrl} target="_blank" rel="noopener noreferrer" className="cs-cta">Open Composi <ArrowSquareOut size={13} weight="bold" /></a>
            <span className="font-mono text-[10px] uppercase tracking-wider text-white/40">{h.meta}</span>
          </div>
        </div>
        <div className="cs-rise absolute inset-x-0 bottom-0 flex justify-center" style={{ '--d': '750ms', perspective: '1000px', height: '78vh' }}>
          <div className="absolute bottom-0" style={{ transformOrigin: 'center top', transform: `translateY(${lerp(10, -27, e)}vh) rotateX(${lerp(22, 0, e)}deg) scale(${lerp(1.5, 2.2, e)})`, boxShadow: '0 40px 80px -20px rgba(0,0,0,0.9)', borderRadius: 10 }}>
            <ComposiNode rows={HERO_ROWS} step={step} />
          </div>
        </div>
        <div className="absolute inset-x-0 flex justify-center font-mono text-[10px] uppercase tracking-[0.25em] text-white/35" style={{ bottom: '36vh', opacity: 1 - clamp(p / 0.15) }}>Scroll</div>
      </div>
    </header>
  );
};

