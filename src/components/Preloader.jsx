import React, { useEffect, useRef, useState } from 'react';
import { playSound } from '../utils/sound';

const MIN_MS = 2000; // long enough for the entrance to play out and be read
const MAX_MS = 6000; // hard stop so a slow asset cannot hold the page
const BAR = 32;
const HASH = '#%@*+=/<>:';

// Hash-code morph: each character flickers through symbols and settles on its target, left to right.
const morph = (target, t) => {
  const n = target.length;
  let out = '';
  for (let i = 0; i < n; i++) {
    const settle = (t * 1.6 - i / n) ;
    if (target[i] === ' ' || settle >= 1) { out += target[i]; continue; }
    out += settle < 0 ? ' ' : HASH[Math.floor(Math.random() * HASH.length)];
  }
  return out;
};

// (kept for reference)
// Dots: filled ● up to the progress, hollow ○ for the rest.
const bar = (p) => {
  const n = Math.round((p / 100) * BAR);
  return `${'●'.repeat(n)}${'○'.repeat(BAR - n)}`;
};

// Everything the first screen needs: fonts, the page itself, and every eager image already in the DOM.
// Lazy images (the ring, the case-study thumbnails below the fold) are not waited for; they load as you scroll.
const collect = () => {
  const jobs = [];
  if (document.fonts && document.fonts.ready) jobs.push({ kind: 'fonts', label: 'fonts', p: document.fonts.ready.catch(() => {}) });
  const imgs = Array.from(document.images).filter((img) => img.loading !== 'lazy' && !img.complete);
  imgs.forEach((img, i) => {
    jobs.push({
      kind: 'images',
      label: `image ${i + 1}/${imgs.length}`,
      p: new Promise((r) => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); }),
    });
  });
  return jobs;
};

export const Preloader = ({ onComplete, soundEnabled }) => {
  const [label, setLabel] = useState('loading');
  const containerRef = useRef(null);
  const dotRefs = useRef([]);
  const pctRef = useRef(null);
  const lineRef = useRef(null);
  const isDoneRef = useRef(false);

  const handleFinish = () => {
    if (isDoneRef.current) return;
    isDoneRef.current = true;
    const c = containerRef.current;
    if (!c) { onComplete(); return; }
    // exit runs as CSS transitions (compositor), so a busy main thread cannot make it stutter
    c.setAttribute('data-exit', '1');
    setTimeout(() => onComplete(), 1250);
  };

  useEffect(() => {
    const start = performance.now();
    const jobs = collect();
    let done = 0;
    let shown = 0;
    let lastP = -1;
    let finished = false;
    let cancelled = false;
    let raf = 0;

    // progress is written straight to the DOM: no React re-render per frame
    const paint = (p) => {
      if (p === lastP) return;
      lastP = p;
      if (pctRef.current) pctRef.current.firstChild.nodeValue = String(p);
      if (lineRef.current) lineRef.current.style.transform = `scaleX(${p / 100})`;
      const n = Math.round((p / 100) * BAR);
      dotRefs.current.forEach((el, i) => {
        if (!el) return;
        const state = i < n ? 'on' : i === n && p < 100 ? 'head' : 'off';
        if (el.dataset.s !== state) { el.dataset.s = state; el.textContent = state === 'off' ? '○' : '●'; }
      });
    };

    const tick = () => {
      const elapsed = performance.now() - start;
      // The page is often already cached when this mounts, so real progress alone starts near 100.
      // Count up on a time curve instead, and let real readiness only hold it back, never push it ahead.
      const t = Math.min(1, elapsed / MIN_MS);
      const curve = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const real = jobs.length ? done / jobs.length : 1;
      const target = finished ? 1 : Math.min(0.99, Math.min(curve, real));
      shown += (target - shown) * 0.2;
      paint(finished ? 100 : Math.min(99, Math.floor(shown * 100)));
      if (finished || elapsed > MAX_MS) {
        paint(100);
        playSound('success', soundEnabled);
        const t0 = performance.now();
        const step = (now) => {
          const k = Math.min(1, (now - t0) / 700);
          setLabel(k < 1 ? morph('ready', k) : 'ready');
          if (k < 1) requestAnimationFrame(step);
          else setTimeout(handleFinish, 120);
        };
        requestAnimationFrame(step);
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    jobs.forEach((j) => j.p.then(() => { if (!cancelled) done += 1; }));
    Promise.all(jobs.map((j) => j.p)).then(() => {
      if (cancelled) return;
      setTimeout(() => { finished = true; }, Math.max(0, MIN_MS - (performance.now() - start)));
    });

    const safety = setTimeout(() => { finished = true; }, MAX_MS);
    raf = requestAnimationFrame(tick);
    return () => { cancelled = true; cancelAnimationFrame(raf); clearTimeout(safety); };
  }, [soundEnabled]);

  const sans = "'Plus Jakarta Sans', system-ui, sans-serif";

  return (
    <div ref={containerRef} className="pl-root fixed inset-0 z-[9999] bg-[#09090B] text-white select-none overflow-hidden flex items-center justify-center">
      <style>{`
        .pl-root { will-change: transform; transition: transform 0.9s cubic-bezier(0.77, 0, 0.175, 1) 0.4s; }
        .pl-root[data-exit] { transform: translate3d(0, -100%, 0); }
        .pl-fade, .pl-rise { transition: opacity 0.45s cubic-bezier(0.23, 1, 0.32, 1), transform 0.45s cubic-bezier(0.23, 1, 0.32, 1); }
        .pl-root[data-exit] .pl-fade, .pl-root[data-exit] .pl-rise { opacity: 0; transform: translate3d(0, -14px, 0); transition-delay: var(--x, 0s); }
        .pl-in-up { animation: pl-up 1.1s cubic-bezier(0.23, 1, 0.32, 1) both; animation-delay: var(--d, 0s); }
        .pl-in-word { animation: pl-word 1.2s cubic-bezier(0.23, 1, 0.32, 1) both; animation-delay: var(--d, 0s); }
        @keyframes pl-up { from { opacity: 0; transform: translate3d(0, 12px, 0) } to { opacity: 1; transform: none } }
        @keyframes pl-word { from { transform: translate3d(0, 115%, 0) } to { transform: none } }
        @keyframes pl-wave { 0%,100% { opacity: .22 } 50% { opacity: .7 } }
        @keyframes pl-head { 0%,100% { opacity: 1 } 50% { opacity: .35 } }
        .pl-dot[data-s="off"] { color: #52525b; animation: pl-wave 2s ease-in-out infinite; animation-delay: var(--d, 0s); }
        .pl-dot[data-s="on"] { color: #fbbf24; }
        .pl-dot[data-s="head"] { color: #fb923c; animation: pl-head 0.8s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .pl-in-up, .pl-in-word { animation: pl-fade-only 0.4s ease both; }
          .pl-dot { animation: none !important }
          .pl-root[data-exit] { transform: none; opacity: 0; transition: opacity 0.3s ease; }
          @keyframes pl-fade-only { from { opacity: 0 } to { opacity: 1 } }
        }
      `}</style>

      <div className="pl-fade absolute top-6 left-6 sm:top-8 sm:left-10 font-mono text-[11px] tracking-[0.2em] uppercase text-zinc-500">Portfolio 2026</div>
      <div className="pl-fade absolute top-6 right-6 sm:top-8 sm:right-10 font-mono text-[11px] tracking-[0.2em] uppercase text-orange-500 w-16 text-right">{label}</div>

      {/* centred stack */}
      <div className="flex flex-col items-center text-center px-6">
        <div className="pl-fade mb-6" style={{ '--x': '0s' }}>
          <img
            className="pl-in-up h-12 sm:h-14 w-auto"
            style={{ '--d': '0.1s', filter: 'invert(1) brightness(2)', mixBlendMode: 'screen' }}
            src="/sumanth_signature.png"
            alt=""
            draggable="false"
          />
        </div>

        <h1 className="flex gap-[0.3em]" style={{ fontFamily: sans, fontWeight: 400, fontSize: 'clamp(1.75rem, 4.5vw, 3rem)', letterSpacing: '-0.025em', lineHeight: 1.1 }}>
          {['Sumanth', 'Reddy'].map((w, i) => (
            <span key={w} className="overflow-hidden pb-[0.15em] -mb-[0.15em] inline-block">
              <span className="pl-rise inline-block" style={{ '--x': `${0.04 * (i + 1)}s` }}>
                <span className="pl-in-word inline-block text-zinc-100" style={{ '--d': `${0.35 + i * 0.14}s` }}>{w}</span>
              </span>
            </span>
          ))}
        </h1>

        <div className="pl-fade" style={{ '--x': '0.1s' }}>
          <p className="pl-in-up mt-3 font-mono text-[11px] tracking-[0.2em] uppercase text-zinc-500" style={{ '--d': '0.75s' }}>Product &amp; graphic designer</p>
        </div>

        {/* dotted ASCII loader: filled dots follow real progress, the lead dot breathes, the rest ripple */}
        <div className="pl-fade" style={{ '--x': '0.14s' }}>
          <div className="pl-in-up mt-9 flex items-center gap-4 font-mono text-[13px] leading-none" style={{ '--d': '0.9s' }} aria-hidden="true">
            <span className="flex gap-[0.4em]">
              {Array.from({ length: BAR }, (_, i) => (
                <span key={i} ref={(el) => { dotRefs.current[i] = el; }} data-s="off" className="pl-dot" style={{ '--d': `${i * 55}ms` }}>○</span>
              ))}
            </span>
            <span className="tabular-nums text-zinc-300 w-10 text-left" style={{ fontFamily: sans, fontWeight: 400, fontSize: '1rem', letterSpacing: '-0.01em' }}>
              <span ref={pctRef}>0</span><span className="text-orange-500">%</span>
            </span>
          </div>
        </div>
      </div>

      <div className="pl-fade absolute bottom-8 inset-x-0 text-center font-mono text-[11px] tracking-[0.2em] uppercase text-zinc-600">Bengaluru, India</div>

      <div className="absolute bottom-0 inset-x-0 h-px bg-white/10">
        <div ref={lineRef} className="h-full bg-orange-500 origin-left" style={{ transform: 'scaleX(0)', willChange: 'transform' }} />
      </div>
    </div>
  );
};
