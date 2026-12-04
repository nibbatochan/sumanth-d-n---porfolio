import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, PaintBrush, Sparkle, Waveform } from '@phosphor-icons/react';
import { ngData } from '../../data/namegeniusData';
import { useInView, usePrefersReducedMotion } from '../../utils/aboutMotion';
import { Rise } from '../nobroker-new/motion-bits';
import '../about/about.css';
import { SpriteCanvas, catWith } from './motion';
import { getLenis } from '../nobroker-new/lenisStore';
import { AsciiField } from './AsciiField';
import { getSpeed } from './scrollSpeed';
import './namegenius.css';

const kicker = 'flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-orange-600 dark:text-orange-400 font-bold';
const h2c = 'text-2xl sm:text-4xl font-bold tracking-tight leading-tight text-zinc-900 dark:text-white';
const pc = 'text-base sm:text-lg text-zinc-600 dark:text-zinc-300 leading-relaxed';
const mono = 'text-[11px] font-mono uppercase tracking-wider text-zinc-400 dark:text-zinc-500 font-semibold';
const label = 'font-mono text-[11px] font-semibold text-zinc-400 dark:text-zinc-500';
// Crisp orange chevron for kickers (replaces the pixelated caret icon).
export const Chevron = () => (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" className="text-orange-600 dark:text-orange-400 shrink-0">
    <path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SHOW_DECISIONS = false;
const wrap = 'py-10 sm:py-12 border-b border-zinc-200 dark:border-zinc-800 space-y-6';

// ---------------------------------------------------------------- ASCII helpers
const GL = '+-=#*%@/<>01';
const scramble = (t, k) => t.split('').map((c, i) => (c === ' ' || i < k ? c : GL[(Math.random() * GL.length) | 0])).join('');

// Text that starts as ASCII noise and resolves left to right once `on` turns true.
export const DecodeText = ({ text, on, ms = 700 }) => {
  const reduced = usePrefersReducedMotion();
  const [out, setOut] = useState(() => (reduced ? text : scramble(text, 0)));
  useEffect(() => {
    if (reduced) { setOut(text); return undefined; }
    if (!on) return undefined;
    const t0 = performance.now();
    const id = setInterval(() => {
      const k = Math.floor(((performance.now() - t0) / (ms / getSpeed())) * text.length);
      if (k >= text.length) { setOut(text); clearInterval(id); } else setOut(scramble(text, k));
    }, 40);
    return () => clearInterval(id);
  }, [on, text, ms, reduced]);
  return (<><span aria-hidden="true">{out}</span><span className="ng-vh">{text}</span></>);
};

const ASCII = (() => {
  const set = ' .:-=+*#%@';
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const rows = [];
  for (let y = 0; y < 70; y++) {
    let r = '';
    for (let x = 0; x < 170; x++) {
      const w = 0.5 + 0.5 * Math.sin(x / 9 + y / 5);
      r += set[Math.min(set.length - 1, Math.floor((w * 0.6 + rnd() * 0.5) * set.length))];
    }
    rows.push(r);
  }
  return rows.join('\n');
})();

// Faint ASCII texture on the right side of the page.
export const AsciiBg = () => <pre aria-hidden="true" className="ng-bg-ascii">{ASCII}</pre>;

// A cat pushes an ASCII cover off a block, left to right, once, when the block scrolls in.
const Curtain = ({ children, cat = 'goggles', delay = 0, ms = 2800 }) => {
  const wrapRef = useRef(null);
  const mover = useRef(null);
  const reduced = usePrefersReducedMotion();
  const seen = useInView(wrapRef, { threshold: 0.2 });
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!seen || reduced || !mover.current) return undefined;
    const a = mover.current.animate(
      [
        { transform: 'translateX(0)', opacity: 0, offset: 0 },
        { opacity: 1, offset: 0.14 },
        { opacity: 1, offset: 0.82 },
        { transform: 'translateX(105%)', opacity: 0, offset: 1 },
      ],
      { duration: ms, delay, easing: 'cubic-bezier(0.37, 0, 0.2, 1)', fill: 'forwards' },
    );
    a.onfinish = () => setDone(true);
    const follow = setInterval(() => { const k = getSpeed(); if (a.playbackRate !== k) a.updatePlaybackRate(k); }, 50);
    return () => { clearInterval(follow); a.cancel(); };
  }, [seen, reduced, ms, delay]);
  return (
    <div ref={wrapRef} className="ng-curtain" data-done={done || reduced}>
      {children}
      {!reduced && (
        <div ref={mover} className="ng-curtain__mover" aria-hidden="true">
          <div className="ng-curtain__cover"><pre className="ng-curtain__ascii">{ASCII}</pre></div>
          <div className="ng-curtain__cat"><SpriteCanvas draw={catWith(cat, true)} w={56} h={60} scale={2} /></div>
        </div>
      )}
    </div>
  );
};

// A screenshot in the gallery's marching-ASCII frame. `landscape` puts a portrait picture in a 16:10 stage with room around it.
// A zoom of {s, x, y} brings the point (x%, y%) of the picture to the centre at scale s.
const zoomTf = (z) => ({ transform: `translate(${50 - z.x * z.s}%, ${50 - z.y * z.s}%) scale(${z.s})`, transformOrigin: '0 0' });
const Frame = ({ src, alt, zoom, landscape = false }) => (
  <div className="relative m-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
    <div className={`overflow-hidden rounded-xl ${landscape ? 'ng-paper' : ''}`} style={zoom || landscape ? { aspectRatio: '16 / 10' } : undefined}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className="block w-full h-auto"
        style={landscape
          ? { width: '100%', height: '100%', objectFit: 'contain', padding: '5% 0' }
          : zoom ? { width: '100%', height: '100%', objectFit: 'cover', ...zoomTf(zoom) } : undefined}
      />
    </div>
  </div>
);

// Kicker and heading. Inside a pinned stage it stays centred with the content it introduces.
const StageHead = ({ num, title, small = false, center = false }) => {
  const ref = useRef(null);
  const seen = useInView(ref, { threshold: 0.4 });
  return (
    <div ref={ref} className={`space-y-3 max-w-3xl ${center ? 'mx-auto text-center' : ''}`}>
      {num && <div className={`${kicker} ${center ? 'justify-center' : ''}`}><Chevron /><span>{num}</span></div>}
      <h2 className={small ? 'text-xl sm:text-2xl font-bold tracking-tight leading-tight text-zinc-900 dark:text-white' : h2c}><DecodeText text={title} on={seen} /></h2>
    </div>
  );
};

// ---------------------------------------------------------------- pin: a tall track with a sticky stage; scroll steps through `count` beats
export const usePin = (count, per, compact = false) => {
  const reduced = usePrefersReducedMotion();
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 64rem)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 64rem)');
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  const pinned = wide && !reduced;
  const track = useRef(null);
  const stage = useRef(null);
  const [now, setNow] = useState(pinned ? -1 : count - 1);
  const [p, setP] = useState(pinned ? 0 : 1);
  const last = useRef([-2, -1]);
  useEffect(() => {
    if (!pinned) { setNow(count - 1); setP(1); return undefined; }
    const box = track.current?.closest('.overflow-y-auto');
    if (!box) return undefined;
    let raf = 0;
    const run = () => {
      raf = 0;
      const sr = box.getBoundingClientRect();
      const r = track.current.getBoundingClientRect();
      const sh = stage.current.getBoundingClientRect().height;
      const scrolled = sr.top + 72 - r.top;
      // The last beat lands at 85% of the track, so the stage lets go soon after it finishes.
      const pp = Math.min(1, Math.max(0, scrolled / Math.max(1, (r.height - sh) * 0.85)));
      const idx = r.top > sr.top + sr.height * 0.7 ? -1 : Math.min(count - 1, Math.floor(pp * count));
      if (idx !== last.current[0]) { last.current[0] = idx; setNow(idx); }
      if (Math.abs(pp - last.current[1]) > 0.003) { last.current[1] = pp; setP(pp); }
    };
    const tick = () => { if (!raf) raf = requestAnimationFrame(run); };
    box.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick);
    tick();
    return () => { box.removeEventListener('scroll', tick); window.removeEventListener('resize', tick); cancelAnimationFrame(raf); };
  }, [pinned, count]);
  // Scroll the box so beat `i` is the active one. Uses the page's Lenis when it exists.
  // The stage height changes with each beat's text, so after the scroll it checks the result and corrects once or twice.
  const jump = (i, tries = 2) => {
    const box = track.current?.closest('.overflow-y-auto');
    if (!box || !stage.current) return;
    const measure = () => {
      const sr = box.getBoundingClientRect();
      const r = track.current.getBoundingClientRect();
      const sh = stage.current.getBoundingClientRect().height;
      const span = Math.max(1, (r.height - sh) * 0.85);
      const scrolled = sr.top + 72 - r.top;
      return { span, scrolled, top: box.scrollTop - scrolled };
    };
    const m = measure();
    const top = m.top + m.span * ((i + 0.5) / count);
    const l = getLenis();
    if (!l) { box.scrollTo({ top, behavior: 'smooth' }); return; }
    l.scrollTo(top, {
      duration: 1.2,
      onComplete: () => {
        const n = measure();
        const idx = Math.min(count - 1, Math.floor(Math.min(1, Math.max(0, n.scrolled / n.span)) * count));
        if (idx !== i && tries > 0) jump(i, tries - 1);
      },
    });
  };
  const trackProps = { ref: track, style: pinned ? { height: `${count * per + 10}vh` } : undefined };
  const stageProps = { ref: stage, className: pinned ? (compact ? 'sticky top-[max(72px,calc(50vh-170px))] space-y-5' : 'sticky top-[72px] h-[calc(100vh-96px)] flex flex-col justify-center gap-5') : 'space-y-5' };
  return { pinned, now, p, trackProps, stageProps, jump };
};

// Head and content sit in one sticky stage, so the heading never drifts away from what it introduces.
// Direction of scroll: 1 forward, -1 when scrolled back.
const useDir = (p) => {
  const prev = useRef(p);
  const dir = useRef(1);
  if (p > prev.current + 1e-4) dir.current = 1;
  else if (p < prev.current - 1e-4) dir.current = -1;
  prev.current = p;
  return dir.current;
};

const Pin = ({ count, per, compact = false, isolate = false, head, children }) => {
  const { pinned, now, p, trackProps, stageProps, jump } = usePin(count, per, compact);
  const dir = useDir(p);
  return (
    <div {...trackProps}>
      <div {...stageProps} className={isolate && pinned ? `${stageProps.className} isolate` : stageProps.className}>
        {head}
        {children({ pinned, now, p, dir, jump })}
      </div>
    </div>
  );
};

// An item that slides in from the left or right as its beat arrives. No box: grouping comes from a rule above.
const Slide = ({ i, now, pinned, side, children, className = '' }) => {
  const on = i <= now;
  const from = side === 'l' ? '-translate-x-16' : 'translate-x-16';
  const state = !pinned ? '' : on ? 'opacity-100' : `opacity-0 ${from}`;
  const active = pinned && i === now;
  return (
    <div className={`relative pl-5 transition-[transform,opacity] duration-500 ease-out ${state} ${className}`}>
      {active && <span aria-hidden="true" className="ng-rail" />}
      {children}
    </div>
  );
};

// ---------------------------------------------------------------- Preloader: NG-01 decodes from noise, then the screen slides up
export const PRELOAD_MS = 1000; // the page waits this long before its own entrance starts
export const Preloader = ({ onDone }) => {
  const [leave, setLeave] = useState(false);
  useEffect(() => {
    const t1 = setTimeout(() => setLeave(true), PRELOAD_MS);
    const t2 = setTimeout(onDone, PRELOAD_MS + 650);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [onDone]);
  return (
    <div role="status" aria-label="Loading NameGenius" className="fixed inset-0 z-[80] grid place-items-center bg-[#151517] text-white transition-transform duration-[650ms] ease-[cubic-bezier(0.76,0,0.24,1)]" style={{ transform: leave ? 'translateY(-100%)' : 'translateY(0)' }}>
      <div className="text-center space-y-3">
        <div className="font-display font-bold tracking-tight text-5xl sm:text-7xl"><DecodeText text="NG-01" on ms={800} /></div>
        <div className="font-mono text-[11px] uppercase tracking-widest text-orange-500">{'> checking the endings'}</div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- Overview (under the header)
// The curtain starts after the preloader and the header entrance. On scroll the frame shrinks into a card.
export const OverviewBody = ({ lead = 0 }) => {
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();
  const [p, setP] = useState(0);
  useEffect(() => {
    if (reduced) return undefined;
    const box = ref.current?.closest('.overflow-y-auto');
    if (!box) return undefined;
    let raf = 0;
    const run = () => {
      raf = 0;
      const sr = box.getBoundingClientRect();
      const r = ref.current.getBoundingClientRect();
      const next = Math.min(1, Math.max(0, (sr.top + 72 - r.top) / (r.height * 0.9)));
      setP((old) => (Math.abs(old - next) > 0.004 ? next : old));
    };
    const tick = () => { if (!raf) raf = requestAnimationFrame(run); };
    box.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick);
    tick();
    return () => { box.removeEventListener('scroll', tick); window.removeEventListener('resize', tick); cancelAnimationFrame(raf); };
  }, [reduced]);
  return (
    <div ref={ref} className="w-full pt-2 pb-8 border-b border-zinc-200 dark:border-zinc-800">
      <div style={reduced ? undefined : { transform: `scale(${1 - 0.08 * p})`, transformOrigin: '50% 0%', clipPath: `inset(-20px round ${Math.round(p * 28)}px)`, opacity: 1 - 0.25 * p }}>
        <Curtain cat="goggles" delay={400 + lead} ms={2800}><Frame src="/namegenius/d01-home.webp" alt="NameGenius home screen with the NG-01 pocket console" /></Curtain>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- 01 Product
// Taken endings in the results screen, as x ranges in percent of the picture: Smalllabs .com and .ai, then the whole Prism and Cadence matrices.
const MATRIX = { x0: 39.4, x1: 60.5, y0: 70.8, y1: 80.1 }; // Prism's extension matrix in d07, percent of the picture
export const Product = () => {
  const d = ngData.product;
  const steps = d.steps;
  const n = steps.length;
  return (
    <section id="ng-product" className={wrap}>
      <div className="space-y-3 max-w-3xl">
        <div className={kicker}><Chevron /><span>{d.kicker}</span></div>
        <h2 className={h2c}>{d.title}</h2>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Rise><p className={pc}>{d.text}</p></Rise>
        <Rise delay={80}><p className={pc}>{d.game}</p></Rise>
      </div>
      <Pin count={n} per={42} compact head={<StageHead title={d.walkTitle} small />}>
        {({ pinned, now, p, dir }) => {
          const cur = Math.max(0, now);
          return (
            <>
              <div className={pinned ? 'grid grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-10 items-center' : 'space-y-6'}>
                <div>
                <ol className="relative space-y-5">
                  {steps.map((s, i) => {
                    const active = !pinned || i === now;
                    const fill = pinned ? Math.min(1, Math.max(0, p * n - i)) : 1;
                    return (
                      <li key={s.name} className="relative pl-8">
                        <span className={`absolute left-0 top-0 w-5 h-5 rounded-full grid place-items-center text-[10px] font-mono font-bold transition-colors duration-150 ${!pinned || i <= now ? 'bg-orange-500 text-white' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'}`}>{i + 1}</span>
                        {i < n - 1 && (
                          <span aria-hidden="true" className="absolute left-[9px] top-5 -bottom-5 w-0.5 bg-zinc-300 dark:bg-zinc-700 overflow-hidden">
                            <span className="absolute inset-x-0 top-0 bg-orange-500" style={{ height: `${fill * 100}%` }} />
                          </span>
                        )}
                        <h3 className="font-bold text-base sm:text-lg text-zinc-900 dark:text-white leading-6">{s.name}</h3>
                        <div className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${active ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                          <div className="overflow-hidden">
                            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed mt-1">{s.text}</p>
                            {!pinned && <div className="mt-3"><Frame src={s.img} zoom={s.zoom} alt={`${s.name} screen`} /></div>}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
                </div>
                {pinned && (
                  <div className="relative m-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
                    <div className="ng-shots relative rounded-xl" style={{ aspectRatio: '4 / 3' }}>
                      <div className="absolute inset-0 overflow-hidden rounded-xl">
                      {steps.map((s, i) => {
                        const flat = { s: 1, x: 50, y: 50 };
                        const z = s.zoom || flat;
                        const prev = steps[i - 1];
                        const same = prev && prev.img === s.img;
                        const t = easeOut(seg(p * n - i, 0, 0.2));
                        const from = same ? (prev.zoom || flat) : z;
                        const k = same ? t : 1;
                        const zs = lerp(from.s, z.s, k), zx = lerp(from.x, z.x, k), zy = lerp(from.y, z.y, k);
                        const wipe = i === 0 || same ? 1 : easeOut(seg(p * n - i, 0, 0.12));
                        const dimIn = i === 2 ? p * n - 2 : 0; // 0..1 across the Check beat
                        const dimOut = 1 - seg(p * n - 3, 0, 0.3);
                        return (
                          <React.Fragment key={s.name}>
                            <img src={s.img} alt={i === cur ? `${s.name} screen` : ''} data-now={i <= cur || undefined}
                              style={{ ...zoomTf({ s: zs, x: zx, y: zy }), clipPath: `inset(0 ${(1 - wipe) * 100}% 0 0)`, zIndex: i }} />
                            {i === 2 && dimIn > 0.3 && dimOut > 0 && (
                              <div aria-hidden="true" className="absolute inset-0 pointer-events-none" style={{ ...zoomTf({ s: zs, x: zx, y: zy }), zIndex: 10, opacity: dimOut }}>
                                <div className="absolute rounded-2xl border border-orange-500 bg-orange-500/5" style={{ left: `${(MATRIX.x0 - 1.6 - 8.333) / 0.8333}%`, width: `${(MATRIX.x1 - MATRIX.x0 + 3.2) / 0.8333}%`, top: `${MATRIX.y0 - 1.6}%`, height: `${MATRIX.y1 - MATRIX.y0 + 3.2}%`, opacity: easeOut(seg(dimIn, 0.3, 0.6)) }} />
                              </div>
                            )}
                          </React.Fragment>
                        );
                      })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
              {pinned && (
                <div className="relative z-20 h-12 mt-8" aria-hidden="true">
                  <div className="absolute left-0 right-0 bottom-2 border-b-2 border-dashed border-zinc-300 dark:border-zinc-700" />
                  <div className="absolute bottom-1.5" style={{ left: `calc(${p} * (100% - 112px))` }}>
                    <div style={{ transform: `scaleX(${dir})` }}><SpriteCanvas draw={catWith('goggles', true)} w={56} h={60} scale={2} /></div>
                  </div>
                </div>
              )}
            </>
          );
        }}
      </Pin>
    </section>
  );
};

// ---------------------------------------------------------------- 02 Game design: tags drift, drop into platforms, the cat hops across, the console zooms in
const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeIn = (t) => t * t;
const lerp = (a, b, t) => a + (b - a) * t;
const TAGS = ['.com', '.io', '.ai']; // the endings named in the product's own screenshots
const STAIR = 34; // px each platform rises
const CAT_H = 66; // cat canvas top sits this far above a platform top, so its feet rest on the block
const ROW_TOP = 58; // tags drift along this line, below the top of the stage
const FLOOR = 196; // top of the first platform

// A still game screen: no input, no motion. It is the "full game" beat.
const GameMock = () => (
  <div className="absolute inset-0 rounded-2xl overflow-hidden bg-zinc-900 text-white">
    <div className="absolute inset-x-0 top-0 flex items-center justify-between px-5 py-3 font-mono text-xs font-bold text-zinc-300">
      <span className="flex gap-1.5">{[0, 1, 2].map((i) => <span key={i} className={`w-3.5 h-3.5 ${i < 2 ? 'bg-orange-500' : 'bg-zinc-700'}`} />)}</span>
      <span>LV 1-3</span>
      <span>SCORE 0420</span>
    </div>
    <div className="absolute inset-x-0 bottom-0 h-16 bg-zinc-800 border-t-4 border-orange-500" />
    <div className="absolute left-[18%] bottom-16">
      <SpriteCanvas draw={catWith('party_hat', false)} w={56} h={60} scale={1.8} />
    </div>
    <div className="absolute right-5 top-14 w-40 space-y-1.5 font-mono text-[10px] font-bold text-zinc-400">
      <div className="flex justify-between"><span>BOSS</span><span>70%</span></div>
      <div className="h-2.5 bg-zinc-700"><div className="h-full w-[70%] bg-emerald-500" /></div>
    </div>
  </div>
);

const GameStage = ({ p, shot }) => {
  const drift = seg(p, 0, 0.22);
  const drop = (i) => easeOut(seg(p, 0.22 + i * 0.04, 0.4 + i * 0.04));
  const hopT = seg(p, 0.4, 0.55) * (TAGS.length - 1); // 0..2: which platform the cat is on, plus progress
  const zoom = easeIn(seg(p, 0.56, 0.72));
  const lab = easeOut(seg(p, 0.8, 0.94));
  const platTop = (i) => FLOOR - i * STAIR;
  const x = (i) => 12 + i * 30; // percent: left edge of platform i
  // Cat cycle per platform k, with s from 0 to 1: sit, walk to the edge, sit, jump, land and sit.
  const k = Math.min(TAGS.length - 2, Math.floor(hopT));
  const s = hopT - k;
  const edge = x(k) + 4;
  let catPct; let catTop; let run = false;
  if (s < 0.1) { catPct = x(k); catTop = platTop(k) - CAT_H; }
  else if (s < 0.4) { const q = easeOut((s - 0.1) / 0.3); catPct = lerp(x(k), edge, q); catTop = platTop(k) - CAT_H; run = true; }
  else if (s < 0.5) { catPct = edge; catTop = platTop(k) - CAT_H; }
  else { const q = (s - 0.5) / 0.5; catPct = lerp(edge, x(k + 1), q); catTop = lerp(platTop(k), platTop(k + 1), q) - CAT_H - Math.sin(q * Math.PI) * 54; }
  const catIn = seg(p, 0.36, 0.4);
  return (
    <div className="relative h-[330px]" aria-hidden="true">
      <div style={{ opacity: 1 - seg(p, 0.58, 0.72) }}>
        {/* marquee tags: drift left to right, then fade away */}
        {[-1, 0, 1, 2, 3].map((kk) => TAGS.map((t, i) => {
          if (kk === 0) return null;
          const left = ((kk * 90 + i * 30 + drift * 30) % 200) - 20;
          return <span key={`${kk}-${t}`} className="absolute font-mono font-bold text-sm text-zinc-300 dark:text-zinc-700" style={{ left: `${left}%`, top: ROW_TOP + 8, opacity: 1 - seg(p, 0.2, 0.3) }}>{t}</span>;
        }))}
        {TAGS.map((t, i) => (
          <span key={t} className="absolute px-4 py-2 rounded-xl border-2 border-zinc-900 dark:border-white bg-white dark:bg-zinc-900 font-mono font-bold text-lg text-zinc-900 dark:text-white shadow-[0_4px_0_0_rgba(24,24,27,0.9)] dark:shadow-[0_4px_0_0_rgba(255,255,255,0.35)]" style={{ left: `${x(i) + drift * 4 * (1 - drop(i))}%`, top: lerp(ROW_TOP, platTop(i), drop(i)) }}>
            {t}
          </span>
        ))}
        <div className="absolute" style={{ left: `calc(${catPct}% - 24px)`, top: catTop, opacity: catIn }}>
          <SpriteCanvas draw={catWith('party_hat', run)} w={72} h={60} scale={1.5} />
        </div>
      </div>
      {/* the still game screen grows from the last platform; the testing lab wipes in over it */}
      <div className="absolute inset-0" style={{ opacity: seg(p, 0.56, 0.62), transform: `scale(${lerp(0.2, 1, zoom)})`, transformOrigin: '72% 62%' }}>
        <GameMock />
      </div>
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${(1 - lab) * 100}% 0 0)` }}>
        <img src={shot.src} alt="" className="block w-full h-full object-cover rounded-2xl" />
      </div>
    </div>
  );
};

// 0 to 1 while an element's top climbs from the bottom edge of the scroll box to 40% of its height. Drives a rise-in.
const useRise = (ref, on) => {
  const [q, setQ] = useState(on ? 0 : 1);
  useEffect(() => {
    if (!on) { setQ(1); return undefined; }
    const box = ref.current?.closest('.overflow-y-auto');
    if (!box) return undefined;
    let raf = 0; let last = -1;
    const run = () => {
      raf = 0;
      const sr = box.getBoundingClientRect();
      const r = ref.current.getBoundingClientRect();
      const v = Math.min(1, Math.max(0, (sr.bottom - r.top) / (sr.height * 0.6)));
      if (Math.abs(v - last) > 0.004) { last = v; setQ(v); }
    };
    const tick = () => { if (!raf) raf = requestAnimationFrame(run); };
    box.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick);
    tick();
    return () => { box.removeEventListener('scroll', tick); window.removeEventListener('resize', tick); cancelAnimationFrame(raf); };
  }, [on]);
  return q;
};

export const GameDesign = () => {
  const d = ngData.game;
  const { pinned, now, p, trackProps, stageProps } = usePin(d.beats.length, 90, false);
  const shots = pinned ? [] : d.shots;
  const rise = useRef(null);
  const q = useRise(rise, pinned);
  const up = (k) => (pinned ? { opacity: q, transform: `translateY(${(1 - q) * k}px)` } : undefined);
  return (
    <section id="ng-game" className={`${wrap} ${pinned ? 'pb-24 sm:pb-32' : ''}`}>
      <div {...trackProps} ref={(el) => { trackProps.ref.current = el; rise.current = el; }}>
        <div {...stageProps} className={pinned ? `${stageProps.className} pt-[72px]` : stageProps.className}>
          <div className="space-y-3 max-w-3xl" style={up(140)}>
            <div className={kicker}><Chevron /><span>{d.kicker}</span></div>
            <h2 className={h2c}>{d.title}</h2>
          </div>
          <div className={pinned ? 'grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10 items-center' : ''} style={up(220)}>
            <div className={pinned ? 'space-y-6' : 'grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-5'}>
              {d.beats.map(([t, x], i) => (
                <Slide key={t} i={i} now={now} pinned={pinned} side="l" className="border-t border-zinc-200 dark:border-zinc-800 pt-4">
                  <span className="font-mono text-orange-600 dark:text-orange-400 font-bold text-sm">{`0${i + 1}`}</span>
                  <h3 className="font-bold text-lg text-zinc-900 dark:text-white mt-1">{t}</h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed mt-1.5">{x}</p>
                </Slide>
              ))}
            </div>
            {pinned && <GameStage p={p} shot={d.shots[1]} />}
          </div>
        </div>
      </div>
      {shots.length > 0 && <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {shots.map((s, i) => (
          <figure key={s.src}>
            <Curtain cat={i || pinned ? 'viking_helmet' : 'party_hat'} ms={2600}><Frame src={s.src} alt={s.alt} landscape={s.pad} zoom={s.pad ? null : { s: 1, x: 50, y: 50 }} /></Curtain>
            <figcaption className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">{s.cap}</figcaption>
          </figure>
        ))}
      </div>}
    </section>
  );
};

// ---------------------------------------------------------------- 04 Define to ship: one cat hops along a road; one stage panel changes at each stop
export const Path = () => {
  const d = ngData.path;
  const n = d.stages.length;
  return (
    <section id="ng-path" className={wrap}>
      <Pin count={n} per={34} compact isolate head={<StageHead num={d.kicker} title={d.title} />}>
        {({ pinned, now, p, dir, jump }) => {
          const cur = Math.max(0, now);
          const st = d.stages[cur];
          const bare = pinned && p < 0.015; // the cat starts with no accessory
          const seated = pinned && p > 0.985; // and sits down at Ship
          const hop = pinned ? Math.round(-Math.abs(Math.sin(p * n * Math.PI * 0.98)) * 18) : 0;
          return (
            <>
              {pinned && (
                <div aria-hidden="true" className="absolute -z-10 inset-x-[-24px] -inset-y-10 pointer-events-none text-zinc-500 dark:text-zinc-400" style={{ opacity: 0.14, WebkitMaskImage: 'radial-gradient(ellipse at center, #000 30%, transparent 75%)', maskImage: 'radial-gradient(ellipse at center, #000 30%, transparent 75%)' }}>
                  <AsciiField />
                </div>
              )}
              <div style={pinned ? { opacity: 1 - 0.8 * seg(p, 0.88, 1), transform: `translateY(${-30 * seg(p, 0.88, 1)}px)` } : undefined}>
              <div className="relative">
                {pinned && (
                  <div className="relative h-32 mb-1" aria-hidden="true">
                    <div className="absolute -bottom-2" style={{ left: `calc(${p} * (100% - 112px))`, transform: `translateY(${hop}px)` }}>
                      <div style={{ transform: `scaleX(${dir})` }}><SpriteCanvas draw={catWith(bare ? null : st.acc, !seated)} w={56} h={60} scale={2} /></div>
                    </div>
                  </div>
                )}
                <div className="relative grid grid-cols-3 sm:grid-cols-6 border-t-2 border-dashed border-zinc-300 dark:border-zinc-700 pt-3 gap-y-9 sm:gap-y-3"  >
                  {d.stages.map((x, i) => (
                    <button key={x.t} type="button" onClick={() => pinned && jump(i)} disabled={!pinned} className="flex flex-col items-center gap-1.5 text-center cursor-pointer disabled:cursor-default">
                      <span className={`-mt-[26px] w-6 h-6 rounded-full grid place-items-center text-[11px] font-mono font-bold transition-colors duration-300 ${i <= now || !pinned ? 'bg-orange-500 text-white' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'}`}>{i + 1}</span>
                      <span className={`text-xs sm:text-sm font-bold transition-colors ${i === now || !pinned ? 'text-zinc-900 dark:text-white' : 'text-zinc-400 dark:text-zinc-500'}`}>{x.t}</span>
                    </button>
                  ))}
                </div>
              </div>
              {pinned ? (
                <div key={cur} className="ng-fade grid md:grid-cols-[minmax(0,1fr)_auto] gap-8 items-start mt-10">
                  <div className="space-y-3 max-w-xl">
                    <h3 className="text-2xl font-bold text-zinc-900 dark:text-white">{st.t}</h3>
                    <p className={pc}>{st.goal}</p>
                    <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed marker:text-orange-500">
                      {st.points.map((x) => <li key={x}>{x}</li>)}
                    </ul>
                  </div>
                  <div className="md:text-right"><span className={mono}>Output</span><p className="font-bold text-zinc-900 dark:text-white">{st.out}</p></div>
                </div>
              ) : (
                <ol className="space-y-8">
                  {d.stages.map((x) => (
                    <li key={x.t} className="border-t border-zinc-200 dark:border-zinc-800 pt-4 space-y-2">
                      <h3 className="font-bold text-lg text-zinc-900 dark:text-white">{x.t}</h3>
                      <p className="text-sm text-zinc-600 dark:text-zinc-300">{x.goal}</p>
                      <ul className="list-disc pl-5 space-y-1 text-sm text-zinc-600 dark:text-zinc-400 marker:text-orange-500">{x.points.map((y) => <li key={y}>{y}</li>)}</ul>
                      <p className="text-xs text-zinc-500">Output: {x.out}</p>
                    </li>
                  ))}
                </ol>
              )}
              </div>
            </>
          );
        }}
      </Pin>

      {SHOW_DECISIONS && (
      <div className="space-y-8 pt-4">
        <h3 className="font-bold text-2xl text-zinc-900 dark:text-white">Key decisions</h3>
        {ngData.decisions.map((k, i) => (
          <Rise key={k.title} delay={i * 60}>
            <div className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-6 items-center">
              <img src={k.img} alt={k.alt} loading="lazy" className="w-full h-auto rounded-xl border border-zinc-200 dark:border-zinc-800" />
              <div className="space-y-3">
                <span className="font-mono text-orange-600 dark:text-orange-400 font-bold text-sm">{`0${i + 1}`}</span>
                <h4 className="font-bold text-lg text-zinc-900 dark:text-white">{k.title}</h4>
                <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed">{k.decision}</p>
                <div className="space-y-1 pt-1"><span className={label}>Why</span><p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">{k.why}</p></div>
                <div className="space-y-1"><span className={label}>Trade-off</span><p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">{k.trade}</p></div>
              </div>
            </div>
          </Rise>
        ))}
      </div>
      )}
    </section>
  );
};

// ---------------------------------------------------------------- 05 Tools: icon and name; on hover a faint random ASCII field for one second
const ICONS = { canvas: PaintBrush, audio: Waveform, fx: Sparkle };

// A logo that arrives as big square dots and sharpens in steps to the real image. Sizes in CSS px, so html zoom does not matter.
const PX_STEPS = [14, 10, 7, 5, 3, 2];
const PixelLogo = ({ src, on, delay = 0, size = 28 }) => {
  const cv = useRef(null);
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    const c = cv.current;
    if (!c) return undefined;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = size * dpr; c.height = size * dpr;
    const g = c.getContext('2d');
    const img = new Image();
    let timers = [];
    let alive = true;
    img.onload = () => {
      if (!alive) return;
      const fit = Math.min(size / img.width, size / img.height);
      const w = img.width * fit; const h = img.height * fit;
      const x0 = (size - w) / 2; const y0 = (size - h) / 2;
      const sharp = () => { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = true; g.clearRect(0, 0, size, size); g.drawImage(img, x0, y0, w, h); };
      const step = (px) => {
        const tw = Math.max(1, Math.round(w / px)); const th = Math.max(1, Math.round(h / px));
        const t = document.createElement('canvas'); t.width = tw; t.height = th;
        t.getContext('2d').drawImage(img, 0, 0, tw, th);
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = false; g.clearRect(0, 0, size, size);
        g.drawImage(t, x0, y0, w, h);
      };
      if (reduced) { sharp(); return; }
      if (!on) { step(PX_STEPS[0]); c.style.opacity = '0'; return; }
      const k = getSpeed();
      timers = PX_STEPS.map((px, i) => setTimeout(() => { c.style.opacity = '1'; step(px); }, (delay + i * 70) / k));
      timers.push(setTimeout(sharp, (delay + PX_STEPS.length * 70) / k));
    };
    img.src = src;
    return () => { alive = false; timers.forEach(clearTimeout); };
  }, [src, on, delay, reduced, size]);
  return <canvas ref={cv} aria-hidden="true" style={{ width: size, height: size, opacity: reduced ? 1 : 0 }} />;
};

const Tile = ({ it, delay = 0 }) => {
  const tileRef = useRef(null);
  const seenTile = useInView(tileRef, { threshold: 0.5 });
  // Hover: an ASCII field flickers inside the tile for about a second, then fades out. It never cuts off.
  const [txt, setTxt] = useState('');
  const [show, setShow] = useState(false);
  const reduced = usePrefersReducedMotion();
  const iv = useRef(0);
  const t1 = useRef(0);
  const t2 = useRef(0);
  const fade = () => { clearTimeout(t1.current); setShow(false); clearTimeout(t2.current); t2.current = setTimeout(() => clearInterval(iv.current), 600); };
  const start = () => {
    if (reduced) return;
    clearInterval(iv.current); clearTimeout(t1.current); clearTimeout(t2.current);
    const gen = () => Array.from({ length: 8 }, () => Array.from({ length: 80 }, () => ' .:-=+*#%@'[(Math.random() * 10) | 0]).join('')).join(String.fromCharCode(10));
    setTxt(gen()); setShow(true);
    iv.current = setInterval(() => setTxt(gen()), 90);
    t1.current = setTimeout(fade, 1000);
  };
  useEffect(() => () => { clearInterval(iv.current); clearTimeout(t1.current); clearTimeout(t2.current); }, []);
  const Icon = ICONS[it.icon];
  return (
    <div ref={tileRef} className="group relative overflow-hidden flex items-center gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 px-4 py-3.5 transition-colors duration-300 hover:border-orange-500/60 focus-visible:border-orange-500/60 outline-none" tabIndex={0} onMouseEnter={start} onFocus={start}>
      <pre aria-hidden="true" className="absolute inset-0 m-0 p-0 font-mono text-[10px] leading-[12px] text-zinc-500/[0.22] dark:text-zinc-400/[0.2] pointer-events-none overflow-hidden whitespace-pre transition-opacity duration-500 ease-out" style={{ opacity: show ? 1 : 0 }}>{txt}</pre>
      <span className="relative w-7 h-7 grid place-items-center shrink-0">
        {Icon ? <Icon size={26} weight="duotone" className="text-orange-600 dark:text-orange-400" />
          : it.logo ? <PixelLogo src={it.logo} on={seenTile} delay={delay} />
          : <span className="font-black text-sm text-zinc-900 dark:text-white">{(it.wordmark || it.name)[0]}</span>}
      </span>
      <span className="relative font-bold text-sm text-zinc-900 dark:text-white">{it.name}</span>
    </div>
  );
};

export const Tools = () => {
  const d = ngData.tools;
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 64rem)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 64rem)');
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  // Wide screens: the section climbs out of the folded rail above it.
  const q = useRise(ref, wide && !reduced);
  return (
    <section id="ng-tools" ref={ref} className={wrap} style={wide && !reduced ? { opacity: q, transform: `translateY(${(1 - q) * 90}px)` } : undefined}>
      <div className="relative space-y-3 max-w-3xl">
        <div className={kicker}><Chevron /><span>{d.kicker}</span></div>
        <h2 className={h2c}>{d.title}</h2>
      </div>
      {d.groups.map((g) => (
        <div key={g.label} className="relative space-y-3">
          <span className={mono}>{g.label}</span>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed max-w-3xl">{g.summary}</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {g.items.map((it, i) => <Rise key={it.name} delay={i * 50}><Tile it={it} delay={i * 90} /></Rise>)}
          </div>
        </div>
      ))}
    </section>
  );
};

// ---------------------------------------------------------------- 06 Reflection: plain columns, pen headings, no containers
// Section 7: lessons light up word by word as the page scrolls. The cat then walks in and sits on the live-app button.
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const LitWords = ({ text, start, total, p, accent }) => text.split(' ').map((w, i) => {
  const lit = clamp01((p / 0.72) * total - (start + i));
  return (
    <span key={i} style={{ opacity: 0.2 + 0.8 * lit, color: accent && lit > 0.5 ? '#EA580C' : undefined, transition: 'color 200ms' }}>{w}{' '}</span>
  );
});

export const Learned = ({ onBack }) => {
  const d = ngData.learned;
  const { pinned, p, trackProps, stageProps } = usePin(1, 190, false);
  const rowRef = useRef(null);
  const btnRef = useRef(null);
  const [seatX, setSeatX] = useState(0);
  useEffect(() => {
    const m = () => { if (btnRef.current) setSeatX(btnRef.current.offsetLeft + btnRef.current.offsetWidth / 2 - 56); };
    m();
    window.addEventListener('resize', m);
    return () => window.removeEventListener('resize', m);
  }, [pinned]);
  // Word counts decide each word's place in the sequence.
  let at = 0;
  const lines = d.points.map((pt) => {
    const tn = pt.t.split(' ').length;
    const xn = pt.x.split(' ').length;
    const l = { ...pt, ts: at, xs: at + tn };
    at += tn + xn;
    return l;
  });
  const total = at;
  const walk = pinned ? clamp01((p - 0.72) / 0.26) : 1;
  const eased = 1 - Math.pow(1 - walk, 3);
  const catX = -140 + (seatX + 140) * eased;
  const seated = walk >= 1;
  const limitsOn = pinned ? clamp01((p - 0.66) / 0.1) : 1;
  return (
    <section id="ng-learned" className={`${wrap.replace(/ border-b.*?800/, '')} pt-16 sm:pt-24`}>
      <div {...trackProps}>
        <div {...stageProps} className={pinned ? `${stageProps.className} pt-[74px]` : stageProps.className}>
          <div className="space-y-3 max-w-3xl">
            <div className={kicker}><Chevron /><span>{d.kicker}</span></div>
            <h2 className={h2c}>{d.title}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-7">
            {lines.map((l) => (
              <div key={l.t} className="space-y-2 text-zinc-900 dark:text-white">
                <h3 className="flex items-start gap-2.5 font-bold text-lg"><Chevron /><span><LitWords text={l.t} start={l.ts} total={total} p={p} accent /></span></h3>
                <p className="text-sm sm:text-base leading-relaxed"><LitWords text={l.x} start={l.xs} total={total} p={p} /></p>
              </div>
            ))}
          </div>
          <div className="space-y-4 pt-2" style={{ opacity: limitsOn, transform: `translateY(${(1 - limitsOn) * 12}px)` }}>
            <h3 className="font-bold text-base text-zinc-900 dark:text-white">Honest limits</h3>
            <div className="grid sm:grid-cols-2 gap-x-10 gap-y-5">
              {d.limits.map((l) => (
                <div key={l.t} className="space-y-1.5">
                  <h4 className="flex items-center gap-2 font-bold text-sm text-zinc-900 dark:text-white"><Chevron />{l.t}</h4>
                  <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">{l.x}</p>
                </div>
              ))}
            </div>
          </div>
          <div ref={rowRef} className="relative flex flex-wrap items-end gap-2 pt-[104px]">
            <div aria-hidden="true" className="absolute top-0 left-0 pointer-events-none" style={{ transform: `translateX(${catX}px)` }}>
              <SpriteCanvas draw={catWith(null, !seated)} w={56} h={60} scale={2} />
            </div>
            <a ref={btnRef} href={ngData.liveUrl} target="_blank" rel="noopener noreferrer" className="relative inline-flex items-center gap-2 px-6 py-3 rounded-full bg-orange-600 hover:bg-orange-500 text-white font-bold text-sm transition-colors">Open the live app <ArrowUpRight weight="bold" /></a>
            <button type="button" onClick={onBack} className="px-6 py-3 rounded-full border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white font-bold text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">Back to work</button>
          </div>
        </div>
      </div>
    </section>
  );
};

// Shared building blocks, also used by the PARTKLED page.
export { Frame, StageHead, Pin, Slide, Curtain, kicker, h2c, pc, mono, wrap };
