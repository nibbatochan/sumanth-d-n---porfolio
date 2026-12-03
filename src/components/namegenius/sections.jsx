import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, PaintBrush, Sparkle, Waveform } from '@phosphor-icons/react';
import { ngData } from '../../data/namegeniusData';
import { useInView, usePrefersReducedMotion } from '../../utils/aboutMotion';
import { Rise } from '../nobroker-new/motion-bits';
import { FrameEdge } from '../about/PhotoFrame';
import '../about/about.css';
import { SpriteCanvas, catWith } from './motion';
import './namegenius.css';

const kicker = 'flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-orange-600 dark:text-orange-400 font-bold';
const h2c = 'text-2xl sm:text-4xl font-bold tracking-tight leading-tight text-zinc-900 dark:text-white';
const pc = 'text-base sm:text-lg text-zinc-600 dark:text-zinc-300 leading-relaxed';
const mono = 'text-[11px] font-mono uppercase tracking-wider text-zinc-400 dark:text-zinc-500 font-semibold';
const label = 'font-mono text-[11px] font-semibold text-zinc-400 dark:text-zinc-500';
// Crisp orange chevron for kickers (replaces the pixelated caret icon).
const Chevron = () => (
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
const DecodeText = ({ text, on, ms = 700 }) => {
  const reduced = usePrefersReducedMotion();
  const [out, setOut] = useState(() => (reduced ? text : scramble(text, 0)));
  useEffect(() => {
    if (reduced) { setOut(text); return undefined; }
    if (!on) return undefined;
    const t0 = performance.now();
    const id = setInterval(() => {
      const k = Math.floor(((performance.now() - t0) / ms) * text.length);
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
    return () => a.cancel();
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
const Frame = ({ src, alt, zoom, landscape = false }) => (
  <div className="ng-edge relative m-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
    <FrameEdge />
    <div className={`overflow-hidden rounded-xl ${landscape ? 'ng-paper' : ''}`} style={zoom || landscape ? { aspectRatio: '16 / 10' } : undefined}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className="block w-full h-auto"
        style={landscape
          ? { width: '100%', height: '100%', objectFit: 'contain', padding: '5% 0' }
          : zoom ? { width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom.s})`, transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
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
const usePin = (count, per, compact = false) => {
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
  const trackProps = { ref: track, style: pinned ? { height: `${count * per + 10}vh` } : undefined };
  const stageProps = { ref: stage, className: pinned ? (compact ? 'sticky top-[max(72px,calc(50vh-170px))] space-y-5' : 'sticky top-[72px] h-[calc(100vh-96px)] flex flex-col justify-center gap-5') : 'space-y-5' };
  return { pinned, now, p, trackProps, stageProps };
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

const Pin = ({ count, per, compact = false, head, children }) => {
  const { pinned, now, p, trackProps, stageProps } = usePin(count, per, compact);
  const dir = useDir(p);
  return (
    <div {...trackProps}>
      <div {...stageProps}>
        {head}
        {children({ pinned, now, p, dir })}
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

// ---------------------------------------------------------------- Overview (under the header)
export const OverviewBody = () => (
  <div className="w-full pt-2 pb-8 border-b border-zinc-200 dark:border-zinc-800">
    <Curtain cat="goggles" delay={400} ms={2800}><Frame src="/namegenius/d01-home.webp" alt="NameGenius home screen with the NG-01 pocket console" /></Curtain>
  </div>
);

// ---------------------------------------------------------------- 01 Product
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
                <ol className="relative space-y-5">
                  {steps.map((s, i) => {
                    const active = !pinned || i === now;
                    const fill = pinned ? Math.min(1, Math.max(0, p * n - i)) : 1;
                    return (
                      <li key={s.name} className="relative pl-8">
                        <span className={`absolute left-0 top-0 w-5 h-5 rounded-full grid place-items-center text-[10px] font-mono font-bold transition-colors duration-300 ${!pinned || i <= now ? 'bg-orange-500 text-white' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'}`}>{i + 1}</span>
                        {i < n - 1 && (
                          <span aria-hidden="true" className="absolute left-[9px] top-5 -bottom-5 w-0.5 bg-zinc-300 dark:bg-zinc-700 overflow-hidden">
                            <span className="absolute inset-x-0 top-0 bg-orange-500" style={{ height: `${fill * 100}%` }} />
                          </span>
                        )}
                        <h3 className="font-bold text-base sm:text-lg text-zinc-900 dark:text-white leading-6">{s.name}</h3>
                        <div className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out ${active ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                          <div className="overflow-hidden">
                            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed mt-1">{s.text}</p>
                            {!pinned && <div className="mt-3"><Frame src={s.img} zoom={s.zoom} alt={`${s.name} screen`} /></div>}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
                {pinned && (
                  <div className="ng-edge relative m-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
                    <FrameEdge />
                    <div className="ng-shots relative overflow-hidden rounded-xl" style={{ aspectRatio: '4 / 3' }}>
                      {steps.map((s, i) => (
                        <img key={s.name} src={s.img} alt={i === cur ? `${s.name} screen` : ''} data-now={i === cur || undefined} style={s.zoom ? { transform: `scale(${s.zoom.s})`, transformOrigin: `${s.zoom.x}% ${s.zoom.y}%` } : undefined} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
              {pinned && (
                <div className="relative h-12 mt-8" aria-hidden="true">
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

// ---------------------------------------------------------------- 02 Game design
export const GameDesign = () => {
  const d = ngData.game;
  return (
    <section id="ng-game" className={wrap}>
      <div className="space-y-3 max-w-3xl">
        <div className={kicker}><Chevron /><span>{d.kicker}</span></div>
        <h2 className={h2c}>{d.title}</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-5">
        {d.beats.map(([t, x], i) => (
          <Rise key={t} delay={i * 80}>
            <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4 space-y-1.5">
              <span className="font-mono text-orange-600 dark:text-orange-400 font-bold text-sm">{`0${i + 1}`}</span>
              <h3 className="font-bold text-lg text-zinc-900 dark:text-white">{t}</h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">{x}</p>
            </div>
          </Rise>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {d.shots.map((s, i) => (
          <figure key={s.src}>
            <Curtain cat={i ? 'viking_helmet' : 'party_hat'} ms={2600}><Frame src={s.src} alt={s.alt} landscape={s.pad} zoom={s.pad ? null : { s: 1, x: 50, y: 50 }} /></Curtain>
            <figcaption className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">{s.cap}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
};

// ---------------------------------------------------------------- 03 How it was built
export const Built = () => {
  const d = ngData.built;
  return (
    <section id="ng-built" className={wrap}>
      <Pin count={d.items.length} per={26} compact head={<StageHead num={d.kicker} title={d.title} />}>
        {({ pinned, now }) => (
          <>
            <p className="text-sm font-bold text-zinc-500 dark:text-zinc-400">{d.sub}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
              {d.items.map(([t, x], i) => (
                <Slide key={t} i={i} now={now} pinned={pinned} side={i % 2 ? 'r' : 'l'} className="border-t border-zinc-200 dark:border-zinc-800 pt-4">
                  <span className="font-mono text-orange-600 dark:text-orange-400 font-bold text-sm">{`0${i + 1}`}</span>
                  <h3 className="font-bold text-lg text-zinc-900 dark:text-white mt-1">{t}</h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed mt-1.5">{x}</p>
                </Slide>
              ))}
            </div>
          </>
        )}
      </Pin>
    </section>
  );
};

// ---------------------------------------------------------------- 04 Define to ship: one cat hops along a road; one stage panel changes at each stop
export const Path = () => {
  const d = ngData.path;
  const n = d.stages.length;
  return (
    <section id="ng-path" className={wrap}>
      <Pin count={n} per={34} compact head={<StageHead num={d.kicker} title={d.title} />}>
        {({ pinned, now, p, dir }) => {
          const cur = Math.max(0, now);
          const st = d.stages[cur];
          const hop = pinned ? Math.round(-Math.abs(Math.sin(p * n * Math.PI * 0.98)) * 18) : 0;
          return (
            <>
              <div className="relative">
                {pinned && (
                  <div className="relative h-32 mb-6" aria-hidden="true">
                    <div className="absolute bottom-0" style={{ left: `calc(${p} * (100% - 112px))`, transform: `translateY(${hop}px)` }}>
                      <div style={{ transform: `scaleX(${dir})` }}><SpriteCanvas draw={catWith(st.acc, true)} w={56} h={60} scale={2} /></div>
                    </div>
                  </div>
                )}
                <div className="relative grid grid-cols-3 sm:grid-cols-6 border-t-2 border-dashed border-zinc-300 dark:border-zinc-700 pt-3 gap-y-3">
                  {d.stages.map((x, i) => (
                    <div key={x.t} className="flex flex-col items-center gap-1.5 text-center">
                      <span className={`-mt-[26px] w-6 h-6 rounded-full grid place-items-center text-[11px] font-mono font-bold transition-colors duration-300 ${i <= now || !pinned ? 'bg-orange-500 text-white' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'}`}>{i + 1}</span>
                      <span className={`text-xs sm:text-sm font-bold transition-colors ${i === now || !pinned ? 'text-zinc-900 dark:text-white' : 'text-zinc-400 dark:text-zinc-500'}`}>{x.t}</span>
                    </div>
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
const CH = ' .:-=+*#%@/|<>';

const Tile = ({ it }) => {
  const [txt, setTxt] = useState('');
  const reduced = usePrefersReducedMotion();
  const iv = useRef(0);
  const to = useRef(0);
  const stop = () => { clearInterval(iv.current); clearTimeout(to.current); setTxt(''); };
  const start = () => {
    if (reduced) return;
    stop();
    const gen = () => Array.from({ length: 4 }, () => Array.from({ length: 44 }, () => CH[(Math.random() * CH.length) | 0]).join('')).join('\n');
    setTxt(gen());
    iv.current = setInterval(() => setTxt(gen()), 80);
    to.current = setTimeout(stop, 1000);
  };
  useEffect(() => () => { clearInterval(iv.current); clearTimeout(to.current); }, []);
  const Icon = ICONS[it.icon];
  return (
    <div className="relative overflow-hidden flex items-center gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 px-4 py-3.5 transition-colors hover:border-orange-500/60 focus-visible:border-orange-500/60 outline-none" tabIndex={0} onMouseEnter={start} onMouseLeave={stop} onFocus={start} onBlur={stop}>
      {txt && <pre aria-hidden="true" className="absolute inset-0 m-0 p-3 font-mono text-[10px] leading-[12px] text-zinc-500/30 dark:text-zinc-400/25 pointer-events-none overflow-hidden whitespace-pre">{txt}</pre>}
      <span className="relative w-7 h-7 grid place-items-center shrink-0">
        {Icon ? <Icon size={26} weight="duotone" className="text-orange-600 dark:text-orange-400" />
          : it.logo ? <img src={it.logo} alt="" className="h-6 w-auto max-w-[28px] object-contain" />
          : <span className="font-black text-sm text-zinc-900 dark:text-white">{(it.wordmark || it.name)[0]}</span>}
      </span>
      <span className="relative font-bold text-sm text-zinc-900 dark:text-white">{it.name}</span>
    </div>
  );
};

export const Tools = () => {
  const d = ngData.tools;
  return (
    <section id="ng-tools" className={wrap}>
      <div className="space-y-3 max-w-3xl">
        <div className={kicker}><Chevron /><span>{d.kicker}</span></div>
        <h2 className={h2c}>{d.title}</h2>
      </div>
      {d.groups.map((g) => (
        <div key={g.label} className="space-y-3">
          <span className={mono}>{g.label}</span>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed max-w-3xl">{g.summary}</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {g.items.map((it, i) => <Rise key={it.name} delay={i * 50}><Tile it={it} /></Rise>)}
          </div>
        </div>
      ))}
    </section>
  );
};

// ---------------------------------------------------------------- 06 Reflection: plain columns, pen headings, no containers
export const Learned = ({ onBack }) => {
  const d = ngData.learned;
  return (
    <section id="ng-learned" className={wrap}>
      <div className="space-y-3 max-w-3xl">
        <div className={kicker}><Chevron /><span>{d.kicker}</span></div>
        <h2 className={h2c}>{d.title}</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-10">
        {d.points.map((p, i) => (
          <Rise key={p.t} delay={i * 60}>
            <div className="space-y-2.5">
              <h3 className="flex items-center gap-2.5 font-bold text-lg text-zinc-900 dark:text-white"><Chevron />{p.t}</h3>
              <p className="text-sm sm:text-base text-zinc-500 dark:text-zinc-400 leading-relaxed">{p.x}</p>
            </div>
          </Rise>
        ))}
      </div>
      <div className="space-y-6 pt-4">
        <h3 className="font-bold text-base text-zinc-900 dark:text-white">Honest limits</h3>
        <div className="grid sm:grid-cols-2 gap-x-10 gap-y-6">
          {d.limits.map((l, i) => (
            <Rise key={l.t} delay={i * 60}>
              <div className="space-y-1.5">
                <h4 className="flex items-center gap-2 font-bold text-sm text-zinc-900 dark:text-white"><Chevron />{l.t}</h4>
                <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">{l.x}</p>
              </div>
            </Rise>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-3 pt-[100px]">
        <a href={ngData.liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-orange-600 hover:bg-orange-500 text-white font-bold text-sm transition-colors">Open the live app <ArrowUpRight weight="bold" /></a>
        <button type="button" onClick={onBack} className="px-6 py-3 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 font-bold text-sm hover:bg-zinc-700 dark:hover:bg-zinc-200 transition-colors">Back to work</button>
      </div>
    </section>
  );
};
