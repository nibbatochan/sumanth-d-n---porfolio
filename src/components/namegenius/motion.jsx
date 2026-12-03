import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { animate, stagger } from 'animejs';
import { useInView, usePrefersReducedMotion } from '../../utils/aboutMotion';
import { playSound } from '../../utils/sound';
import { renderCatSprite, renderMantisSniper } from './sprites/gameSprites';
import './namegenius.css';

// The page's scroll container (the fixed overlay). Everything below reads scroll from it.
export const ScrollerCtx = createContext(null);

// Calls onChange(p) with 0..1 as `ref` moves from `from` to `to` (fractions of the scroller height, measured at the element's top).
// Uses plain rects, not ScrollTrigger: the site runs html { zoom: 0.85 } and rect ratios stay correct under zoom.
export const useScrollProgress = (ref, onChange, { from = 0.95, to = 0.3, span = 0 } = {}) => {
  const scroller = useContext(ScrollerCtx);
  const cb = useRef(onChange);
  cb.current = onChange;
  useEffect(() => {
    const el = ref.current;
    const box = scroller?.current;
    if (!el || !box) return undefined;
    let raf = 0;
    const run = () => {
      raf = 0;
      const sr = box.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      let p;
      if (span) {
        // Sticky track: progress across the track's own scrollable length.
        const total = r.height - sr.height;
        p = total > 0 ? (sr.top - r.top) / total : 0;
      } else {
        const top = (r.top - sr.top) / sr.height;
        p = (from - top) / (from - to);
      }
      cb.current(Math.min(1, Math.max(0, p)));
    };
    const tick = () => { if (!raf) raf = requestAnimationFrame(run); };
    box.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick);
    tick();
    return () => { box.removeEventListener('scroll', tick); window.removeEventListener('resize', tick); cancelAnimationFrame(raf); };
  }, [ref, scroller, from, to, span]);
};

// ---------------------------------------------------------------- Keycap title
// Each letter drops in as a keycap, one after another, with a click.
export const KeycapTitle = ({ lines, soundEnabled, armed = true }) => {
  const text = lines.join('');
  const root = useRef(null);
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    if (!armed || reduced || !root.current) return undefined;
    const caps = root.current.querySelectorAll('.ng-cap');
    const timers = [];
    animate(caps, { translateY: [-60, 0], opacity: [0, 1], rotate: [() => (Math.random() * 10 - 5), 0], duration: 420, delay: stagger(60, { start: 150 }), ease: 'outBack' });
    caps.forEach((_, i) => timers.push(setTimeout(() => playSound('click', soundEnabled), 150 + i * 60 + 300)));
    return () => timers.forEach(clearTimeout);
  }, [armed, reduced, soundEnabled]);
  return (
    <h1 ref={root} aria-label={text} className="flex flex-col gap-2">
      {lines.map((line, li) => (
        <span key={line} aria-hidden="true" className="flex gap-1.5 sm:gap-2">
          {line.split('').map((ch, i) => (
            <span key={i} className="ng-cap" style={reduced ? undefined : { opacity: 0 }}>{ch}</span>
          ))}
        </span>
      ))}
    </h1>
  );
};

// ---------------------------------------------------------------- Domain check section
// The section title is a domain with a status pill. The body starts after the pill settles.
export const NgSection = ({ id, domain, status = 'Open', children, className = '', dark, dither = true }) => {
  const head = useRef(null);
  const seen = useInView(head, { threshold: 0.8 });
  const reduced = usePrefersReducedMotion();
  const [stage, setStage] = useState(reduced ? 3 : 0); // 0 idle, 1 checking, 2 settled, 3 body
  useEffect(() => {
    if (!seen || reduced) return undefined;
    setStage(1);
    const a = setTimeout(() => setStage(2), 550);
    const b = setTimeout(() => setStage(3), 800);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [seen, reduced]);
  const taken = status === 'Taken';
  return (
    <section id={id} className={`relative py-24 sm:py-32 ${className}`}>
      {dither && <DitherEdge dark={dark} />}
      <div ref={head} className="flex items-center gap-4 mb-10 sm:mb-14 font-mono text-sm sm:text-lg">
        <span className="font-bold tracking-wide text-zinc-900 dark:text-white">{domain}</span>
        <span className={`ng-pill ${stage === 2 || stage === 3 ? (taken ? 'ng-pill-bad' : 'ng-pill-ok') : ''}`} aria-live="polite">
          {stage >= 2 ? <><i />{status}</> : stage === 1 ? <span className="ng-dots" aria-hidden="true"><b /><b /><b /></span> : <>—</>}
        </span>
      </div>
      <div className={`ng-body ${stage >= 3 ? 'ng-go' : ''}`}>{children}</div>
    </section>
  );
};

// ---------------------------------------------------------------- Dither dissolve
// A pixel mask in the page color covers the top of a section and breaks up in an ordered (Bayer) pattern as it scrolls in.
const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
const COLS = 96;
const ROWS = 40;

export const DitherEdge = ({ dark }) => {
  const host = useRef(null);
  const cv = useRef(null);
  const reduced = usePrefersReducedMotion();
  const last = useRef(-1);
  useScrollProgress(host, (p) => {
    const c = cv.current;
    if (!c || reduced) return;
    if (Math.abs(p - last.current) < 0.02 && p !== 1 && p !== 0) return;
    last.current = p;
    if (p >= 0.999) { c.style.display = 'none'; return; }
    c.style.display = 'block';
    const g = c.getContext('2d');
    g.clearRect(0, 0, COLS, ROWS);
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const t = (BAYER[(y % 8) * 8 + (x % 8)] + 0.5) / 64;
        // Fade the mask toward the bottom of the band so there is no hard edge.
        const bandFade = y / ROWS;
        const edge = p + bandFade * 0.35;
        if (t >= edge) { g.fillStyle = dark ? '#0C0C0E' : '#F5F5F7'; g.fillRect(x, y, 1, 1); }
        else if (t >= edge - 0.035) { g.fillStyle = 'rgba(234,88,12,0.4)'; g.fillRect(x, y, 1, 1); }
      }
    }
  }, { from: 0.98, to: 0.3 });
  return (
    <div ref={host} aria-hidden="true" className="absolute inset-x-0 top-0 h-[70vh] pointer-events-none z-20">
      {!reduced && <canvas ref={cv} width={COLS} height={ROWS} className="w-full h-full" style={{ imageRendering: 'pixelated' }} />}
    </div>
  );
};

// ---------------------------------------------------------------- CRT power-on
// Remounts (via key) each time the picture changes, so the animation plays again.
export const CrtScreen = ({ src, alt, className = '' }) => (
  <div className={`ng-crt-wrap ${className}`}>
    <img key={src} src={src} alt={alt} className="ng-crt block w-full h-auto" />
    <div className="ng-scan" aria-hidden="true" />
  </div>
);

// ---------------------------------------------------------------- Sprites
// Draws one of the game's canvas sprites. `frameRef` lets the caller set the frame; otherwise it counts up at 60 fps.
export const SpriteCanvas = ({ draw, w, h, scale = 2, frameRef = null, className = '' }) => {
  const cv = useRef(null);
  const seen = useInView(cv, { threshold: 0.01, once: false });
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    const c = cv.current;
    if (!c || !seen) return undefined;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    let raf = 0;
    let f = 0;
    const loop = () => {
      g.clearRect(0, 0, w, h);
      draw(g, frameRef ? frameRef.current : f);
      if (!reduced) { f += 1; raf = requestAnimationFrame(loop); }
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [seen, draw, w, h, frameRef, reduced]);
  return <canvas ref={cv} width={w} height={h} className={className} style={{ width: w * scale, height: h * scale, imageRendering: 'pixelated' }} aria-hidden="true" />;
};

export const drawCat = (g, frame) => renderCatSprite(g, 6, 8, true, 0, frame, false, null, 0);
export const drawMantis = (g, frame) => renderMantisSniper(g, { x: 4, y: 4, w: 36, h: 32, frame, actionState: 'walk' });

// The cat runs along a ground line as the page scrolls from hero to problem.
export const CatRun = () => {
  const track = useRef(null);
  const wrap = useRef(null);
  const frame = useRef(0);
  const reduced = usePrefersReducedMotion();
  useScrollProgress(track, (p) => {
    if (!wrap.current) return;
    const max = (track.current?.clientWidth || 0) - 64;
    wrap.current.style.transform = `translateX(${Math.round(p * max)}px)`;
    frame.current = Math.floor(p * 160);
  }, { from: 1, to: 0.35 });
  return (
    <div ref={track} aria-hidden="true" className="relative h-14 -my-6 pointer-events-none">
      <div className="absolute left-0 right-0 bottom-3 border-b border-dashed border-zinc-300 dark:border-zinc-700" />
      <div ref={wrap} className="absolute left-0 bottom-3" style={reduced ? { transform: 'translateX(50%)' } : undefined}>
        <SpriteCanvas draw={drawCat} w={56} h={44} scale={1} frameRef={frame} />
      </div>
    </div>
  );
};

const STILL = { current: 0 };

// The cat stands at the left of the divider and fires one bolt. The bolt hits the terminal. Plays once, then calls onHit.
export const CatShot = ({ onHit, soundEnabled }) => {
  const box = useRef(null);
  const bolt = useRef(null);
  const spark = useRef(null);
  const seen = useInView(box, { threshold: 0.8 });
  const reduced = usePrefersReducedMotion();
  const done = useRef(false);
  useEffect(() => {
    if (!seen || done.current) return undefined;
    done.current = true;
    if (reduced) { onHit(); return undefined; }
    const width = box.current.clientWidth - 90;
    const t = setTimeout(() => {
      playSound('pop', soundEnabled);
      animate(bolt.current, { translateX: [0, width], opacity: [1, 1], duration: 420, ease: 'inQuad', onComplete: () => {
        bolt.current.style.opacity = 0;
        animate(spark.current, { scale: [0.2, 1.4], opacity: [1, 0], duration: 320, ease: 'outExpo' });
        onHit();
      } });
    }, 350);
    return () => clearTimeout(t);
  }, [seen, reduced, onHit, soundEnabled]);
  return (
    <div ref={box} aria-hidden="true" className="relative h-16 my-2 pointer-events-none">
      <div className="absolute left-0 right-0 bottom-3 border-b border-dashed border-zinc-300 dark:border-zinc-700" />
      <div className="absolute left-0 bottom-3"><SpriteCanvas draw={drawCat} w={56} h={44} scale={1} frameRef={STILL} /></div>
      <i ref={bolt} className="ng-bolt" style={{ opacity: 0 }} />
      <i ref={spark} className="ng-spark" style={{ opacity: 0 }} />
    </div>
  );
};
