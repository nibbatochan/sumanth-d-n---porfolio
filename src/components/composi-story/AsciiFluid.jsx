import React, { useEffect, useRef } from 'react';

// ASCII fluid: a light fluid on a coarse grid. The pointer pushes ink along its path. The ink swirls, fades, and is drawn as ASCII glyphs.
// Recreated from the look of "ASCII Fluid" on 21st.dev (id 29271, code not fetched). Own code, CPU only, 30 fps, pauses off screen.
const RAMP = ' .:-=+*#%@';
const CELL = 14;

export const AsciiFluid = ({ reduced = false, className = '' }) => {
  const cv = useRef(null);
  useEffect(() => {
    const c = cv.current; const box = c.parentElement; const g = c.getContext('2d');
    let cols = 0; let rows = 0; let d; let u; let v; let d2; let u2; let v2;
    let raf = 0; let last = 0; let visible = true; let t = 0;
    const ptr = { x: 0, y: 0, on: false };
    const size = () => {
      const w = box.clientWidth; const h = box.clientHeight; const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = w * dpr; c.height = h * dpr; c.style.width = `${w}px`; c.style.height = `${h}px`; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / CELL); rows = Math.ceil(h / CELL); const n = cols * rows;
      d = new Float32Array(n); u = new Float32Array(n); v = new Float32Array(n); d2 = new Float32Array(n); u2 = new Float32Array(n); v2 = new Float32Array(n);
      g.font = `${CELL * 0.9}px "JetBrains Mono", ui-monospace, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
    };
    const sample = (a, x, y) => {
      x = Math.min(cols - 1.001, Math.max(0, x)); y = Math.min(rows - 1.001, Math.max(0, y));
      const i = Math.floor(x); const j = Math.floor(y); const fx = x - i; const fy = y - j; const k = j * cols + i;
      return (a[k] * (1 - fx) + a[k + 1] * fx) * (1 - fy) + (a[k + cols] * (1 - fx) + a[k + cols + 1] * fx) * fy;
    };
    const splat = (cx, cy, dx, dy, amt) => {
      for (let y = Math.max(0, Math.floor(cy - 3)); y <= Math.min(rows - 1, Math.ceil(cy + 3)); y++) {
        for (let x = Math.max(0, Math.floor(cx - 3)); x <= Math.min(cols - 1, Math.ceil(cx + 3)); x++) {
          const r = Math.hypot(x - cx, y - cy); if (r > 3) continue; const w = 1 - r / 3; const k = y * cols + x;
          d[k] = Math.min(1.6, d[k] + amt * w); u[k] += dx * w; v[k] += dy * w;
        }
      }
    };
    const step = () => {
      t += 0.033;
      // a slow ambient stirrer, so the field lives without a pointer
      splat(cols * (0.5 + 0.38 * Math.sin(t * 0.5)), rows * (0.55 + 0.25 * Math.sin(t * 0.8 + 1)), Math.cos(t * 0.5) * 0.9, Math.cos(t * 0.8 + 1) * 0.5, 0.12);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const k = y * cols + x; const bx = x - u[k] * 1.4; const by = y - v[k] * 1.4;
        d2[k] = sample(d, bx, by) * 0.972; u2[k] = sample(u, bx, by) * 0.965; v2[k] = sample(v, bx, by) * 0.965;
        // a little swirl
        u2[k] += Math.sin(y * 0.35 + t) * 0.012; v2[k] += Math.cos(x * 0.3 - t) * 0.012;
      }
      [d, d2] = [d2, d]; [u, u2] = [u2, u]; [v, v2] = [v2, v];
    };
    const draw = () => {
      g.clearRect(0, 0, cols * CELL, rows * CELL);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const val = d[y * cols + x]; if (val < 0.05) continue;
        const ch = RAMP[Math.min(RAMP.length - 1, Math.floor(val * 7))];
        g.fillStyle = `rgba(198,241,53,${Math.min(1, 0.25 + val * 0.75).toFixed(2)})`; g.fillText(ch, x * CELL + CELL / 2, y * CELL + CELL / 2);
      }
    };
    const loop = (now) => { raf = requestAnimationFrame(loop); if (!visible || now - last < 33) return; last = now; step(); draw(); };
    const move = (e) => {
      const r = box.getBoundingClientRect(); const x = (e.clientX - r.left) / CELL; const y = (e.clientY - r.top) / CELL;
      if (ptr.on) splat(x, y, (x - ptr.x) * 0.9, (y - ptr.y) * 0.9, 0.5);
      ptr.x = x; ptr.y = y; ptr.on = true;
    };
    const ro = new ResizeObserver(size); ro.observe(box); size();
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; }); io.observe(box);
    if (reduced) { for (let i = 0; i < 40; i++) { step(); } draw(); } else { box.addEventListener('pointermove', move, { passive: true }); raf = requestAnimationFrame(loop); }
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); box.removeEventListener('pointermove', move); };
  }, [reduced]);
  return <canvas ref={cv} aria-hidden="true" className={`absolute inset-0 pointer-events-none ${className}`} />;
};
