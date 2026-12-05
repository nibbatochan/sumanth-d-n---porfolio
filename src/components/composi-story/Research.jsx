/*
 * Adapted patterns and licences:
 * - ASCII field cell sampling, glyph atlas and ramp adapted from Canvas UI
 *   (`Asciify` & `AsciiSweep`, MIT + Commons Clause License Condition v1.0,
 *   Copyright (c) 2026 David Haz). Used as part of an application/website;
 *   not redistributed as a standalone component.
 * - List reveal pattern adapted from Magic UI
 *   (`docs/composi-page/references/code/magicui/animated-list.json`, MIT License).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ChartBar,
  DiceFive,
  Ear,
  GithubLogo,
  GoogleChromeLogo,
  Lock,
  Robot,
  Sparkle,
  Waveform,
} from '@phosphor-icons/react';
import { csData } from '../../data/composiStoryData';
import { useInView, usePrefersReducedMotion } from '../../utils/aboutMotion';
import { useBlip } from './blip';
import { Kicker } from './sections';

const ICONS = {
  GithubLogo,
  GoogleChromeLogo,
  Waveform,
  ChartBar,
  Robot,
  Lock,
  DiceFive,
  Ear,
  Sparkle,
};

const Icon = ({ name, size = 18, className = '' }) => {
  const C = ICONS[name] || Sparkle;
  return <C size={size} weight="duotone" className={className} aria-hidden="true" />;
};

// Glyph ramp and font stack matching Canvas UI Asciify.
const GLYPH_RAMP = ' .-=+xX0S8#@';
const MONO_FONT = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
const RIPPLE_LIFE = 1.35;
const MAX_RIPPLES = 4;
const SUBCELL_OFFSETS = [
  [0.25, 0.25],
  [0.75, 0.25],
  [0.25, 0.75],
  [0.75, 0.75],
];

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const smoothstep = (edge0, edge1, x) => {
  const k = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return k * k * (3 - 2 * k);
};

// Trim a copy field to one sentence of at most maxWords words without mutating data.
const trimSentence = (text, maxWords = 14) => {
  if (!text) return '';
  const trimmed = text.trim();
  const match = trimmed.match(/^.+?[.!?](?=\s|$)/);
  const firstSentence = match ? match[0].trim() : trimmed;
  const words = firstSentence.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return firstSentence;
  const clipped = words.slice(0, maxWords).join(' ').replace(/[,;:]+$/, '');
  return /[.!?]$/.test(clipped) ? clipped : `${clipped}.`;
};

// Deterministic cell hash matching Canvas UI's hash12 feel for subtle organic flicker.
const hashCell = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// Two-row glyph atlas (crisp row + soft crest glow row), adapted from Canvas UI buildAsciifyAtlas.
const buildWaveAtlas = (cellW, cellH, dpr, isDark) => {
  const glyphs = Array.from(GLYPH_RAMP);
  const w = Math.max(4, Math.round(cellW * dpr));
  const h = Math.max(6, Math.round(cellH * dpr));
  const canvas = document.createElement('canvas');
  canvas.width = w * glyphs.length;
  canvas.height = h * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { canvas, w, h, count: glyphs.length };

  const fontSize = Math.max(7, Math.round(h * 0.88));
  ctx.font = `600 ${fontSize}px ${MONO_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const baseColor = isDark ? '#c6f135' : '#4d7c0f';
  const crestColor = isDark ? '#e6ff8a' : '#65a30d';
  const glowColor = isDark ? 'rgba(198, 241, 53, 0.9)' : 'rgba(101, 163, 13, 0.55)';
  const blur = Math.max(2, h * 0.28);
  const shift = canvas.width + h * 4;

  glyphs.forEach((glyph, idx) => {
    const cx = idx * w + w / 2;
    const cy = h / 2 + h * 0.04;

    // Row 0: crisp body glyph
    ctx.save();
    ctx.beginPath();
    ctx.rect(idx * w, 0, w, h);
    ctx.clip();
    ctx.fillStyle = baseColor;
    ctx.fillText(glyph, cx, cy);
    ctx.restore();

    // Row 1: bright crest glyph with phosphor halo
    ctx.save();
    ctx.beginPath();
    ctx.rect(idx * w, h, w, h);
    ctx.clip();
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = blur;
    ctx.shadowOffsetX = shift;
    ctx.fillStyle = crestColor;
    ctx.fillText(glyph, cx - shift, cy + h);
    ctx.fillStyle = crestColor;
    ctx.fillText(glyph, cx, cy + h);
    ctx.restore();
  });

  return { canvas, w, h, count: glyphs.length };
};

// Sample the three-layer wave field + pointer ripples at normalized (u in [0,1], v in [-1,1]).
const sampleWaveField = (u, v, t, ripples, pointer) => {
  const cu = clamp(u, 0, 1);
  // Broad middle plateau for full amplitude/visibility, tapering smoothly to zero at both ends.
  const ampEnv = Math.pow(Math.sin(Math.PI * cu), 0.38);
  const alphaEnv = smoothstep(0, 0.2, cu) * smoothstep(1, 0.8, cu);
  const vFade = clamp(1 - Math.pow(Math.abs(v), 5), 0, 1);

  // Three layered waves: primary carrier, harmonic swell, fine overtone.
  const w1 = Math.sin(u * 13.2 - t * 1.1) * 0.54;
  const w2 = Math.sin(u * 6.1 + t * 0.68 + 1.05) * 0.32;
  const w3 = Math.sin(u * 24.5 - t * 1.85 + 2.3) * 0.16;

  let rippleDisp = 0;
  let rippleEnergy = 0;

  if (pointer.inside) {
    const dx = u - pointer.u;
    const dy = (v * 0.5 + 0.5 - pointer.v) * 0.55;
    const dist = Math.hypot(dx, dy);
    const prox = Math.exp(-dist * dist * 55);
    rippleDisp += Math.sin(dist * 34 - t * 5.2) * prox * 0.2;
    rippleEnergy = Math.max(rippleEnergy, prox * 0.85);
  }

  for (let i = 0; i < ripples.length; i += 1) {
    const r = ripples[i];
    const k = clamp(r.age / RIPPLE_LIFE, 0, 1);
    const radius = 0.04 + k * 0.32;
    const dx = u - r.u;
    const dy = (v * 0.5 + 0.5 - r.v) * 0.55;
    const dist = Math.hypot(dx, dy);
    const ring = Math.exp(-Math.pow((dist - radius) / 0.048, 2));
    const fade = (1 - k) * (1 - k);
    rippleDisp += Math.sin((dist - radius) * 42) * ring * fade * 0.22;
    rippleEnergy = Math.max(rippleEnergy, ring * fade);
  }

  const composite = clamp((w1 + w2 + w3 + rippleDisp) * 0.88, -0.9, 0.9) * ampEnv;
  const layer2 = clamp((w2 * 1.3 + w3 * 0.8) * 0.82, -0.84, 0.84) * ampEnv;
  const layer3 = clamp((w1 * 0.68 - w3 * 1.3) * 0.8, -0.82, 0.82) * ampEnv;

  const band1 = Math.max(0, 1 - Math.abs(v - composite) / (0.04 + 0.32 * ampEnv));
  const band2 = Math.max(0, 1 - Math.abs(v - layer2) / (0.03 + 0.24 * ampEnv)) * 0.65;
  const band3 = Math.max(0, 1 - Math.abs(v - layer3) / (0.025 + 0.18 * ampEnv)) * 0.48;

  const spine = Math.max(band1, band2, band3);
  const crestFactor = clamp(Math.abs(composite) * 1.25, 0, 1);
  const density = clamp(
    (spine * (0.78 + 0.22 * crestFactor) + rippleEnergy * 0.45) * alphaEnv * vFade,
    0,
    1,
  );
  const crestGlow = clamp(
    ((band1 * crestFactor - 0.22) / 0.78 + rippleEnergy * 0.55) * alphaEnv * vFade,
    0,
    1,
  );

  return { density, crestGlow, rippleEnergy };
};

const AsciiWaveCanvas = ({ active, reduced }) => {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const activeRef = useRef(active);
  const wakeRef = useRef(null);

  activeRef.current = active;

  useEffect(() => {
    if (active) wakeRef.current?.();
  }, [active]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let raf = 0;
    let visible = true;
    let disposed = false;
    let lastNow = 0;
    let t = reduced ? 0.85 : 0;

    const pointer = { u: 0.5, v: 0.5, inside: false };
    const ripples = [];
    let lastTrailTime = 0;

    const grid = {
      width: 1,
      height: 1,
      dpr: 1,
      cols: 104,
      rows: 17,
      cellW: 8,
      cellH: 12,
      atlas: null,
    };

    const isDarkMode = () => document.documentElement.classList.contains('dark');

    const rebuildSize = () => {
      const w = Math.max(240, wrap.clientWidth);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // Span full content width with at least 104 ASCII columns.
      const cols = Math.max(104, Math.floor(w / 8));
      const rows = 17;
      const cellW = w / cols;
      const cellH = Math.max(10, Math.min(14, Math.round(cellW * 1.6)));
      const h = Math.round(rows * cellH);

      grid.width = w;
      grid.height = h;
      grid.dpr = dpr;
      grid.cols = cols;
      grid.rows = rows;
      grid.cellW = cellW;
      grid.cellH = cellH;

      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      grid.atlas = buildWaveAtlas(cellW, cellH, dpr, isDarkMode());
    };

    const drawFrame = () => {
      if (!grid.atlas) return;
      const { cols, rows, cellW, cellH, dpr, atlas } = grid;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (!activeRef.current && !reduced) return;

      const glyphCount = atlas.count;
      const tick = Math.floor(t * 9);
      ctx.imageSmoothingEnabled = true;

      for (let c = 0; c < cols; c += 1) {
        const cellU = (c + 0.5) / cols;
        const endFade = smoothstep(0, 0.2, cellU) * smoothstep(1, 0.8, cellU);
        const glyphScale = clamp(0.25 + 0.75 * endFade, 0, 1);
        if (endFade < 0.01) continue;

        for (let r = 0; r < rows; r += 1) {
          // 2x2 subcell sampling per cell, adapted from Canvas UI Asciify's CELLS pass.
          let sumDensity = 0;
          let sumCrest = 0;
          let sumRipple = 0;
          for (let s = 0; s < SUBCELL_OFFSETS.length; s += 1) {
            const [ox, oy] = SUBCELL_OFFSETS[s];
            const su = (c + ox) / cols;
            const sv = ((r + oy) / rows) * 2 - 1;
            const sample = sampleWaveField(su, sv, t, ripples, pointer);
            sumDensity += sample.density;
            sumCrest += sample.crestGlow;
            sumRipple += sample.rippleEnergy;
          }

          const density = sumDensity * 0.25;
          const crestGlow = sumCrest * 0.25;
          const rippleEnergy = sumRipple * 0.25;

          const alpha = clamp(density + crestGlow * 0.22, 0, 1);
          if (density < 0.008 || alpha < 0.008) continue;

          // Subtle cell wobble & ripple scramble at high energy.
          const level = hashCell(c * 1.73 + 4.1, r * 2.17);
          const wobble =
            ((hashCell(c + tick * 0.37, r + tick * 0.71) - 0.5) * 0.08 +
              (level - 0.5) * 0.07) *
            endFade;
          const tone = clamp(Math.pow(density, 0.82) + wobble, 0, 1);
          let glyphIndex = Math.min(
            glyphCount - 1,
            Math.max(1, Math.floor(tone * (glyphCount - 1) + 0.5)),
          );

          if (rippleEnergy > 0.25 && hashCell(c * 3.1 + tick, r * 5.7) < rippleEnergy * 0.45) {
            glyphIndex = Math.min(
              glyphCount - 1,
              Math.max(2, Math.floor(hashCell(c + tick, r) * glyphCount)),
            );
          }

          const isCrest = crestGlow > 0.24;
          const srcRow = isCrest ? 1 : 0;

          const dw = cellW * dpr;
          const dh = cellH * dpr;
          const gw = dw * glyphScale;
          const gh = dh * glyphScale;
          const gx = c * dw + (dw - gw) * 0.5;
          const gy = r * dh + (dh - gh) * 0.5;

          ctx.globalAlpha = alpha;
          ctx.drawImage(
            atlas.canvas,
            glyphIndex * atlas.w,
            srcRow * atlas.h,
            atlas.w,
            atlas.h,
            gx,
            gy,
            gw,
            gh,
          );
        }
      }
      ctx.globalAlpha = 1;
    };

    const stepLoop = (now) => {
      raf = 0;
      if (disposed || !visible || document.hidden) return;

      if (!lastNow) lastNow = now;
      const dt = clamp((now - lastNow) / 1000, 0.001, 0.05);
      lastNow = now;

      if (activeRef.current && !reduced) {
        t += dt * 0.6;
      }

      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        ripples[i].age += dt;
        if (ripples[i].age >= RIPPLE_LIFE) ripples.splice(i, 1);
      }

      drawFrame();

      if (!reduced && (activeRef.current || ripples.length > 0)) {
        raf = requestAnimationFrame(stepLoop);
      }
    };

    const wake = () => {
      if (disposed || raf || !visible || document.hidden || reduced) return;
      if (!activeRef.current && ripples.length === 0) return;
      lastNow = 0;
      raf = requestAnimationFrame(stepLoop);
    };
    wakeRef.current = wake;

    const spawnRipple = (u, v) => {
      ripples.push({ u, v, age: 0 });
      if (ripples.length > MAX_RIPPLES) ripples.shift();
    };

    const updatePointer = (e) => {
      if (reduced) return;
      const rect = canvas.getBoundingClientRect();
      const u = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      const v = clamp((e.clientY - rect.top) / Math.max(1, rect.height), 0, 1);
      pointer.u = u;
      pointer.v = v;
      pointer.inside = true;
      const now = performance.now();
      if (now - lastTrailTime > 110) {
        lastTrailTime = now;
        spawnRipple(u, v);
      }
      wake();
    };

    const onPointerLeave = () => {
      pointer.inside = false;
    };

    const onPointerDown = (e) => {
      if (reduced) return;
      const rect = canvas.getBoundingClientRect();
      const u = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      const v = clamp((e.clientY - rect.top) / Math.max(1, rect.height), 0, 1);
      spawnRipple(u, v);
      wake();
    };

    const onVisibilityChange = () => {
      if (!document.hidden && visible) wake();
    };

    const ro = new ResizeObserver(() => {
      rebuildSize();
      drawFrame();
    });
    ro.observe(wrap);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) wake();
      },
      { threshold: 0.02 },
    );
    io.observe(wrap);

    const themeObserver = new MutationObserver(() => {
      grid.atlas = buildWaveAtlas(grid.cellW, grid.cellH, grid.dpr, isDarkMode());
      drawFrame();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    canvas.addEventListener('pointermove', updatePointer, { passive: true });
    canvas.addEventListener('pointerleave', onPointerLeave, { passive: true });
    canvas.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    rebuildSize();
    drawFrame();
    if (!reduced && activeRef.current) wake();

    return () => {
      disposed = true;
      wakeRef.current = null;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      themeObserver.disconnect();
      canvas.removeEventListener('pointermove', updatePointer);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [reduced]);

  return (
    <div ref={wrapRef} className="w-full select-none" aria-hidden="true">
      <canvas ref={canvasRef} className="block w-full cursor-crosshair" />
    </div>
  );
};

// Staggered block reveal adapted from Magic UI AnimatedList (spring settling, no scale(0)).
const REVEAL_SPRING = { type: 'spring', stiffness: 350, damping: 40 };

const RevealBlock = ({ show, delaySec = 0, reduced, className = '', children }) => {
  if (reduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial={{ opacity: 0, transform: 'translateY(14px) scale(0.985)' }}
      animate={
        show
          ? { opacity: 1, transform: 'translateY(0px) scale(1)' }
          : { opacity: 0, transform: 'translateY(14px) scale(0.985)' }
      }
      transition={{ ...REVEAL_SPRING, delay: show ? delaySec : 0 }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

const ResearchRow = ({ icon, title, line, index, blockDelaySec, show, reduced, onClick }) => {
  const rowContent = (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-start gap-3.5 text-left w-full py-1 rounded-lg transition-transform duration-150 ease-out active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-600 dark:focus-visible:ring-[#c6f135]"
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-zinc-100 dark:bg-[#0e0e10] text-lime-600 dark:text-[#c6f135] ring-1 ring-zinc-200 dark:ring-white/10 transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
        <Icon name={icon} size={18} />
      </span>
      <span className="min-w-0">
        <span className="block font-bold text-zinc-800 dark:text-zinc-100 group-hover:text-zinc-950 dark:group-hover:text-white transition-colors">
          {title}
        </span>
        <span className="block text-sm text-zinc-500 dark:text-zinc-400 leading-snug">
          {line}
        </span>
      </span>
    </button>
  );

  if (reduced) return <li>{rowContent}</li>;

  return (
    <motion.li
      initial={{ opacity: 0, transform: 'translateY(10px) scale(0.985)' }}
      animate={
        show
          ? { opacity: 1, transform: 'translateY(0px) scale(1)' }
          : { opacity: 0, transform: 'translateY(10px) scale(0.985)' }
      }
      transition={{ ...REVEAL_SPRING, delay: show ? blockDelaySec + index * 0.045 : 0 }}
    >
      {rowContent}
    </motion.li>
  );
};

export const ResearchChapter = () => {
  const d = csData.research;
  const blip = useBlip();
  const reduced = usePrefersReducedMotion();
  const sectionRef = useRef(null);
  const waveRef = useRef(null);
  // The wave starts its trip only when the wave band itself is on screen, so the arrival is seen.
  const entered = useInView(waveRef, { threshold: 0.6, once: true });

  const [phase, setPhase] = useState(reduced ? 'reveal' : 'idle');

  useEffect(() => {
    if (reduced) {
      setPhase('reveal');
      return undefined;
    }
    if (entered && phase === 'idle') {
      setPhase('wave');
    }
    return undefined;
  }, [entered, phase, reduced]);

  // Safety fallback so staggered content always reveals even if the wave arrival callback is throttled.
  useEffect(() => {
    if (reduced || phase !== 'wave') return undefined;
    const fallbackTimer = setTimeout(() => {
      setPhase((cur) => (cur === 'wave' ? 'reveal' : cur));
    }, 1700);
    return () => clearTimeout(fallbackTimer);
  }, [phase, reduced]);

  const handleWaveSettled = useCallback(() => {
    setPhase((cur) => (cur === 'wave' ? 'reveal' : cur));
  }, []);

  const showBlocks = reduced || phase === 'reveal';
  const waveActive = reduced || phase === 'wave' || phase === 'reveal';

  return (
    <section
      id="cs-research"
      ref={sectionRef}
      className="py-20 sm:py-28 border-b border-zinc-200 dark:border-zinc-800"
    >
      <div className="relative">
      <div ref={waveRef} className="-mx-4 sm:-mx-6 xl:mx-0 px-4 sm:px-6 xl:px-0">
        <motion.div
          initial={reduced ? false : { opacity: 0, x: '125vw' }}
          animate={
            waveActive
              ? { opacity: 1, x: '0%' }
              : { opacity: 0, x: '125vw' }
          }
          transition={
            reduced
              ? { duration: 0 }
              : { duration: 1.15, ease: [0.23, 1, 0.32, 1] }
          }
          onAnimationComplete={waveActive ? handleWaveSettled : undefined}
        >
          <AsciiWaveCanvas active={waveActive} reduced={reduced} />
        </motion.div>
      </div>

      <div className="absolute inset-0 flex items-center pointer-events-none">
      <div className="space-y-2 max-w-3xl pointer-events-auto">
        <RevealBlock show={showBlocks} delaySec={0} reduced={reduced}>
          <Kicker>{d.kicker}</Kicker>
        </RevealBlock>
        <RevealBlock show={showBlocks} delaySec={0.05} reduced={reduced}>
          <h2 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            {d.title}
          </h2>
        </RevealBlock>
        <RevealBlock show={showBlocks} delaySec={0.1} reduced={reduced}>
          <p className="text-lg sm:text-xl text-zinc-600 dark:text-zinc-300 leading-snug max-w-2xl">
            {d.lead}
          </p>
        </RevealBlock>
      </div>
      </div>
      </div>

      <div className="mt-4 grid md:grid-cols-2 gap-x-12 gap-y-10">
        <RevealBlock show={showBlocks} delaySec={0.24} reduced={reduced} className="space-y-5">
          <h3 className="font-mono text-[11px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            {d.toolsTitle}
          </h3>
          <ul className="space-y-5">
            {d.tools.map(([ic, t, l], i) => (
              <ResearchRow
                key={t}
                icon={ic}
                title={t}
                line={l}
                index={i}
                blockDelaySec={0.24}
                show={showBlocks}
                reduced={reduced}
                onClick={() => blip(i)}
              />
            ))}
          </ul>
        </RevealBlock>

        <RevealBlock show={showBlocks} delaySec={0.42} reduced={reduced} className="space-y-5">
          <h3 className="font-mono text-[11px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            {d.mechTitle}
          </h3>
          <ul className="space-y-5">
            {d.mech.map(([ic, t, l], i) => (
              <ResearchRow
                key={t}
                icon={ic}
                title={t}
                line={l}
                index={i}
                blockDelaySec={0.42}
                show={showBlocks}
                reduced={reduced}
                onClick={() => blip(d.tools.length + i)}
              />
            ))}
          </ul>
        </RevealBlock>
      </div>

      <RevealBlock show={showBlocks} delaySec={0.58} reduced={reduced} className="mt-10 space-y-5">
        <h3 className="font-mono text-[11px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
          Skills I made
        </h3>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
          {d.skillsCreated.map((skill) => (
            <li
              key={skill.name}
              className="pt-4 border-t border-zinc-200 dark:border-white/10 space-y-1.5"
            >
              <p className="font-mono text-sm sm:text-base font-bold text-zinc-900 dark:text-white">
                {skill.name}
              </p>
              <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                {trimSentence(skill.why)}
              </p>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                {trimSentence(skill.does)}
              </p>
            </li>
          ))}
        </ul>
      </RevealBlock>
    </section>
  );
};
